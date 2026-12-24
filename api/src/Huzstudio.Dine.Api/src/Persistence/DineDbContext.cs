using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public sealed class DineDbContext(DbContextOptions<DineDbContext> options) : DbContext(options)
{
    public DbSet<CatalogCommandRow> CatalogCommands => Set<CatalogCommandRow>();
    public DbSet<BillingCommandRow> BillingCommands => Set<BillingCommandRow>();
    public DbSet<ContactRow> Contacts => Set<ContactRow>();
    public DbSet<WorkspaceRow> Workspaces => Set<WorkspaceRow>();
    public DbSet<MenuRow> Menus => Set<MenuRow>();
    public DbSet<PublicationRow> Publications => Set<PublicationRow>();
    public DbSet<MenuVersionRow> Versions => Set<MenuVersionRow>();
    public DbSet<BackupRow> Backups => Set<BackupRow>();
    public DbSet<AssetRow> Assets => Set<AssetRow>();
    public DbSet<OperationEventRow> Events => Set<OperationEventRow>();
    public DbSet<DomainRow> Domains => Set<DomainRow>();
    protected override void OnModelCreating(ModelBuilder model)
    {
        MenuVisitModel.Configure(model);
        model.Entity<CatalogCommandRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.CreatedAt, x.Id }); e.Property(x => x.Payload).HasColumnType("jsonb"); e.Property(x => x.Actor).HasMaxLength(36); e.Property(x => x.Action).HasMaxLength(40); e.Property(x => x.TargetId).HasMaxLength(100); e.Property(x => x.Period).HasMaxLength(20); e.Property(x => x.Reason).HasMaxLength(500); e.Property(x => x.Status).HasMaxLength(32); e.Property(x => x.Fingerprint).HasMaxLength(64); e.Property(x => x.ProviderId).HasMaxLength(100); });
        model.Entity<DineSupportCommand>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.OrganizationId, x.CreatedAt, x.Id }); e.Property(x => x.Actor).HasMaxLength(36); e.Property(x => x.Operation).HasMaxLength(300); e.Property(x => x.Fingerprint).HasMaxLength(64); e.Property(x => x.Reason).HasMaxLength(500); e.Property(x => x.Status).HasMaxLength(32); });
        model.Entity<DineSupportNote>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.OrganizationId, x.CreatedAt, x.Id }); e.Property(x => x.Actor).HasMaxLength(36); e.Property(x => x.Text).HasMaxLength(2000); e.Property(x => x.Version).IsConcurrencyToken(); });
        model.Entity<BillingCommandRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.OrganizationId, x.CreatedAt, x.Id }); e.Property(x => x.ActorId).HasMaxLength(36); e.Property(x => x.Action).HasMaxLength(40); e.Property(x => x.Reason).HasMaxLength(500); e.Property(x => x.Fingerprint).HasMaxLength(64); e.Property(x => x.Status).HasMaxLength(32); e.Property(x => x.ProviderId).HasMaxLength(100); e.Property(x => x.TargetId).HasMaxLength(100); e.Property(x => x.Period).HasMaxLength(20); e.Property(x => x.Currency).HasMaxLength(3); });
        model.Entity<ContactRow>(e => { e.HasKey(x => x.Id); e.Property(x => x.Name).HasMaxLength(100); e.Property(x => x.Email).HasMaxLength(254); e.Property(x => x.Business).HasMaxLength(160); e.Property(x => x.Topic).HasMaxLength(100); e.Property(x => x.Message).HasMaxLength(3000); e.HasIndex(x => x.CreatedAt); });
        model.Entity<WorkspaceRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => x.OrganizationId).IsUnique(); e.HasAlternateKey(x => new { x.Id, x.OrganizationId }); e.HasIndex(x => x.QrId).IsUnique(); e.Property(x => x.Settings).HasColumnType("jsonb"); e.Property(x => x.Version).IsConcurrencyToken(); });
        model.Entity<MenuRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.OrganizationId, x.RestaurantId, x.CreatedAt, x.Id }); e.HasAlternateKey(x => new { x.Id, x.OrganizationId }); e.HasOne<WorkspaceRow>().WithMany().HasForeignKey(x => new { x.RestaurantId, x.OrganizationId }).HasPrincipalKey(x => new { x.Id, x.OrganizationId }).OnDelete(DeleteBehavior.Cascade); e.Property(x => x.Draft).HasColumnType("jsonb"); e.Property(x => x.Version).IsConcurrencyToken(); });
        model.Entity<PublicationRow>(e => { e.HasKey(x => x.MenuId); e.HasOne<MenuRow>().WithOne().HasForeignKey<PublicationRow>(x => new { x.MenuId, x.OrganizationId }).HasPrincipalKey<MenuRow>(x => new { x.Id, x.OrganizationId }).OnDelete(DeleteBehavior.Cascade); e.HasIndex(x => new { x.RestaurantId, x.IsDefault }).IsUnique().HasFilter("\"IsDefault\" = true"); e.Property(x => x.Snapshot).HasColumnType("jsonb"); e.HasIndex(x => x.RestaurantId).IsUnique().HasFilter("\"IsPublished\" = true"); });
        model.Entity<MenuVersionRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.MenuId, x.Version }).IsUnique(); e.HasOne<MenuRow>().WithMany().HasForeignKey(x => new { x.MenuId, x.OrganizationId }).HasPrincipalKey(x => new { x.Id, x.OrganizationId }).OnDelete(DeleteBehavior.Cascade); e.Property(x => x.Snapshot).HasColumnType("jsonb"); });
        model.Entity<BackupRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.OrganizationId, x.CreatedAt, x.Id }); e.Property(x => x.Payload).HasColumnType("jsonb"); });
        model.Entity<AssetRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => x.Key).IsUnique(); e.HasIndex(x => new { x.OrganizationId, x.CreatedAt }); });
        model.Entity<OperationEventRow>(e => { e.HasKey(x => x.Id); e.HasIndex(x => new { x.OrganizationId, x.CreatedAt, x.Id }); });
        model.Entity<DomainRow>(e => { e.HasKey(x => x.OrganizationId); e.HasIndex(x => x.Subdomain).IsUnique(); e.HasIndex(x => x.CustomDomain).IsUnique(); e.Property(x => x.PublishedBusiness).HasColumnType("jsonb"); e.Property(x => x.Version).IsConcurrencyToken(); });
    }
}
