#!/usr/bin/env python3
"""Own a disposable PostgreSQL database and run Dine integration tests without live services."""
import argparse
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
import time
import uuid

ROOT = Path(__file__).resolve().parents[1]
IMAGE = "postgres:18@sha256:edb0c08dc33befd0262ab3b5cf1c4f3f8cfd8b09e88c05b45adee29d6761ddb6"


def command(args, *, env=None, sql=None, label="command", tests=False, timeout=180):
    result = subprocess.run(args, cwd=ROOT, env=env, input=sql, text=True, capture_output=True, timeout=timeout)
    if tests:
        for line in result.stdout.splitlines():
            if any(marker in line for marker in ("Passed!", "Başarılı!", "Failed ", "Başarısız ", "Toplam", "Total")):
                print(line)
    if result.returncode:
        raise RuntimeError(label + " failed; private provider/connection diagnostics suppressed")
    return result.stdout.strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--filter", default="TestCategory=PostgreSQL")
    parser.add_argument("--post-check", nargs=argparse.REMAINDER, help="Run an explicit local integration command with isolated DB environment")
    args = parser.parse_args()
    container = "dine-test-" + uuid.uuid4().hex[:12]
    try:
        with tempfile.TemporaryDirectory(prefix="dine-verification-") as folder:
            owner_password, runtime_password = secrets.token_hex(24), secrets.token_hex(24)
            env_file = Path(folder) / "postgres.env"
            env_file.write_text("POSTGRES_PASSWORD=" + secrets.token_hex(24) + "\nPOSTGRES_DB=dine_test\n")
            env_file.chmod(0o600)
            command(["docker", "run", "--detach", "--rm", "--name", container, "--env-file", str(env_file), "--publish", "127.0.0.1::5432", "--memory", "512m", "--cpus", "1", IMAGE], label="PostgreSQL container")
            for _ in range(100):
                probe = subprocess.run(["docker", "exec", container, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", "dine_test"], capture_output=True)
                if probe.returncode == 0:
                    break
                time.sleep(.1)
            else:
                raise RuntimeError("PostgreSQL startup exceeded its budget")
            sql = f"""CREATE ROLE dine_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '{owner_password}';
CREATE ROLE dine_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '{runtime_password}';
ALTER DATABASE dine_test OWNER TO dine_owner;
REVOKE ALL ON DATABASE dine_test FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE dine_test TO dine_runtime;
GRANT USAGE ON SCHEMA public TO dine_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE dine_owner IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO dine_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE dine_owner IN SCHEMA public GRANT USAGE ON SEQUENCES TO dine_runtime;
"""
            command(["docker", "exec", "-i", container, "psql", "-U", "postgres", "-d", "dine_test", "-v", "ON_ERROR_STOP=1"], sql=sql, label="isolated DB roles")
            details = json.loads(command(["docker", "inspect", container]))[0]
            port = details["NetworkSettings"]["Ports"]["5432/tcp"][0]["HostPort"]
            base = "Host=127.0.0.1;Port=" + port + ";Database=dine_test;SSL Mode=Disable;Include Error Detail=false;"
            environment = dict(os.environ)
            environment.update({"DOTNET_ENVIRONMENT": "Development", "Dine__MigrationConnectionString": base + "Username=dine_owner;Password=" + owner_password,
                                "Dine__RuntimeConnectionString": base + "Username=dine_runtime;Password=" + runtime_password,
                                "DINE_TEST_CONTAINER": container, "DINE_TEST_CONNECTION": base + "Username=dine_runtime;Password=" + runtime_password,
                                "DINE_TEST_KEY_DIRECTORY": str(Path(folder) / "keys")})
            Path(environment["DINE_TEST_KEY_DIRECTORY"]).mkdir(mode=0o700)
            command(["dotnet", "restore", "Huzstudio.Dine.sln", "--locked-mode"], label="locked restore/audit")
            command(["dotnet", "build", "Huzstudio.Dine.sln", "-c", "Release", "--no-restore"], label="Release build")
            migration = ["dotnet", "run", "--project", "src/Huzstudio.Dine.Api", "-c", "Release", "--no-build", "--no-restore", "--no-launch-profile", "--", "--migrate"]
            command(migration, env=environment, label="Dine migration")
            command(migration, env=environment, label="idempotent Dine migration")
            command(["dotnet", "test", "Huzstudio.Dine.sln", "-c", "Release", "--no-build", "--no-restore", "--filter", args.filter], env=environment, label="PostgreSQL tests", tests=True)
            if args.post_check:
                command(args.post_check, env=environment, label="explicit post-check", tests=True, timeout=600)
            print("Dine isolated PostgreSQL verification passed; no live customer data or provider credentials used.")
            return 0
    except (RuntimeError, OSError, subprocess.TimeoutExpired) as error:
        print(str(error))
        return 1
    finally:
        subprocess.run(["docker", "rm", "--force", container], capture_output=True)


if __name__ == "__main__":
    raise SystemExit(main())
