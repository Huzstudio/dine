import { Badge, Button, Checkbox } from '../../components/ui';

// Native table layout fixture: mirrors route columns without authentication or data writes.
export function NativeTablesFixture() {
  return (
    <main>
      {['menus-table--numbered', 'operations-menu-table', 'operations-recovery-table'].map(
        (kind) => {
          const numbered = kind === 'menus-table--numbered';
          const recovery = kind === 'operations-recovery-table';
          return (
            <div key={kind} className="menus-table-scroll">
              <table className={`menus-table ${kind}`}>
                <thead>
                  <tr>
                    {!recovery && (
                      <th>
                        {numbered ? (
                          '#'
                        ) : (
                          <Checkbox appearance="checkbox" aria-label="Select all menus" />
                        )}
                      </th>
                    )}
                    <th>Ad</th>
                    <th>{recovery ? 'Tür' : 'Durum'}</th>
                    <th>Oluşturulma tarihi</th>
                    {(numbered || recovery) && (
                      <th>
                        <span className={numbered ? 'menus-visually-hidden' : undefined}>
                          İşlemler
                        </span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {!recovery && (
                      <td>
                        {numbered ? (
                          '1'
                        ) : (
                          <Checkbox appearance="checkbox" aria-label="Select menu" />
                        )}
                      </td>
                    )}
                    <td>
                      <a className="menus-name" href="#menu">
                        ÇokUzunBoşluksuzMenüAdıMobilGörünümKontrolü
                      </a>
                      <time className="menus-created-mobile">21 Eki 2026 12:00</time>
                    </td>
                    <td>
                      <Badge variant={recovery ? 'default' : 'green'} compactOnMobile={!recovery}>
                        {recovery ? 'Silme öncesi kurtarma' : 'Etkin'}
                      </Badge>
                    </td>
                    <td>
                      <time>21 Eki 2026 12:00</time>
                    </td>
                    {(numbered || recovery) && (
                      <td>
                        {recovery ? (
                          <Button variant="light">Geri yükle</Button>
                        ) : (
                          <Button
                            iconOnly
                            icon="Layout_grid-2_Outlined"
                            aria-label="Menu actions"
                          />
                        )}
                      </td>
                    )}
                  </tr>
                </tbody>
              </table>
            </div>
          );
        },
      )}
    </main>
  );
}
