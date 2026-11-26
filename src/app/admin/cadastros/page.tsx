import { adminNavigationDenied, adminPageHeaders } from "../admin-navigation";
import { AdminFrame } from "../admin-frame";
import type { ReactNode } from "react";
import { PublicIcon } from "../../public-icon";
import { brazilianStates } from "../../../lib/locations";
import { adminRegistry } from "../../../lib/registry";
import { saveRegistryForm } from "./actions";

type Registry = NonNullable<Awaited<ReturnType<typeof adminRegistry>>>;
type Person = Registry["people"][number];
type Season = Registry["seasons"][number];
type Opponent = Registry["opponents"][number];

function PersonForm({ accounts, person }: { accounts: Registry["accounts"]; person?: Person }) {
  const available = accounts.filter((account) => account.active || account.id === person?.account_id);
  return (
    <form className="identity-form" action={saveRegistryForm}>
      <input type="hidden" name="operation" value="person" />
      {person && <input type="hidden" name="id" value={person.id} />}
      <label>Nome<input name="name" defaultValue={person?.name} minLength={2} maxLength={120} required /></label>
      <label>
        Conta vinculada
        <select name="account_id" defaultValue={person?.account_id ?? ""}>
          <option value="">Sem conta vinculada</option>
          {available.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}
        </select>
      </label>
      {person?.athlete ? <input type="hidden" name="athlete" value="on" />
        : <label>Registrar como atleta <select name="athlete"><option value="">Não</option><option value="on">Sim</option></select></label>}
      <label>Nome esportivo<input name="sporting_name" defaultValue={person?.sporting_name ?? ""} maxLength={120} /></label>
      <label>Posição<input name="position" defaultValue={person?.position ?? ""} maxLength={80} /></label>
      <label>Número da camisa<input name="shirt_number" type="number" min={0} max={2147483647} defaultValue={person?.shirt_number ?? ""} /></label>
      <button className="action">{person ? "Salvar pessoa" : "Cadastrar pessoa"}</button>
    </form>
  );
}

function SeasonForm({ season }: { season?: Season }) {
  return (
    <form className="identity-form" action={saveRegistryForm}>
      <input type="hidden" name="operation" value="season" />
      {season && <input type="hidden" name="id" value={season.id} />}
      <label>Nome da temporada<input name="label" maxLength={100} defaultValue={season?.label} required /></label>
      <label>Início<input type="date" name="starts_on" defaultValue={season?.starts_on} required /></label>
      <label>Fim<input type="date" name="ends_on" defaultValue={season?.ends_on} required /></label>
      {season && <label>Situação <select name="archived" defaultValue={season.archived ? "on" : ""}><option value="">Ativa</option><option value="on">Arquivada</option></select></label>}
      <button className="action">{season ? "Salvar temporada" : "Cadastrar temporada"}</button>
    </form>
  );
}

function OpponentForm({ opponent }: { opponent?: Opponent }) {
  return (
    <form className="identity-form" action={saveRegistryForm}>
      <input type="hidden" name="operation" value="opponent" />
      {opponent && <input type="hidden" name="id" value={opponent.id} />}
      <label>Nome do adversário<input name="label" minLength={2} maxLength={120} defaultValue={opponent?.name} required /></label>
      <label>UF<select name="state" defaultValue={opponent?.state ?? ""}>
        <option value="">Não informada</option>
        {brazilianStates.map((state) => <option key={state}>{state}</option>)}
      </select></label>
      <label>Cidade<input name="city" maxLength={100} defaultValue={opponent?.city ?? ""} /></label>
      <label>Bairro<input name="neighborhood" maxLength={100} defaultValue={opponent?.neighborhood ?? ""} /></label>
      <label>Escudo (PNG ou JPEG, até 512 KB)<input type="file" name="crest" accept="image/png,image/jpeg" /></label>
      {opponent && <label>Situação <select name="archived" defaultValue={opponent.archived ? "on" : ""}><option value="">Ativo</option><option value="on">Arquivado</option></select></label>}
      <button className="action">{opponent ? "Salvar adversário" : "Cadastrar adversário"}</button>
    </form>
  );
}

const registrySections = {
  pessoas: { title: "Pessoas e atletas", icon: "overview", button: "Cadastrar pessoa" },
  vinculos: { title: "Categorias de vínculo", icon: "opponents", button: "Cadastrar categoria" },
  temporadas: { title: "Temporadas", icon: "schedule", button: "Cadastrar temporada" },
  adversarios: { title: "Times adversários", icon: "ball", button: "Cadastrar time" },
} as const;

function RegistrySection({ id, count, form, children }: {
  id: keyof typeof registrySections;
  count: number;
  form: ReactNode;
  children: ReactNode;
}) {
  const { title, icon, button } = registrySections[id];
  return (
    <section id={id} className="panel club-registry-section" aria-labelledby={id + "-titulo"}>
      <div className="club-section-heading">
        <h2 className="club-section-title" id={id + "-titulo"}><PublicIcon name={icon} /> {title}</h2>
        <span className="club-registry-count" aria-label={`${count} registros`}>{count}</span>
      </div>
      <details className="club-registry-create" open={count === 0}>
        <summary>{button}</summary>
        {form}
      </details>
      {children}
    </section>
  );
}

export default async function RegistryPage({
  searchParams,
}: { searchParams: Promise<{ salvo?: string; erro?: string }> }) {
  const requestHeaders = await adminPageHeaders();
  const registry = await adminRegistry(requestHeaders);
  if (!registry) return adminNavigationDenied(requestHeaders, "cadastros");
  const { salvo, erro } = await searchParams;

  return (
    <AdminFrame section="cadastros" title="Cadastros do clube">
      {salvo === "1" && <p role="status">Cadastro salvo.</p>}
      {erro === "1" && <p role="alert">Não foi possível salvar. Confira os campos, as datas e se a conta já está vinculada.</p>}

      <nav className="club-registry-nav" aria-label="Seções de cadastros">
        {Object.entries(registrySections).map(([id, item]) => (
          <a key={id} href={`#${id}`}><PublicIcon name={item.icon} /><span>{item.title}</span></a>
        ))}
      </nav>
      <div className="club-registry-layout">
        <RegistrySection id="pessoas" count={registry.people.length} form={<PersonForm accounts={registry.accounts} />}>
        {registry.people.map((person) => (
          <details key={person.id}>
            <summary>{person.name} · {person.sporting_name ?? (person.athlete ? "Atleta" : "Pessoa")} ({person.id.slice(0, 8)})</summary>
            <PersonForm person={person} accounts={registry.accounts} />
            <h3>Histórico de vínculos</h3>
            <ul>{registry.memberships.filter((item) => item.person_id === person.id).map((item) => (
              <li key={item.id}>{item.label} · início {item.starts_on.split("-").reverse().join("/")} · {item.ends_on ? `encerramento ${item.ends_on.split("-").reverse().join("/")}` : "sem data de encerramento"}</li>
            ))}</ul>
            {registry.types.length > 0 && (
              <form className="identity-form" action={saveRegistryForm}>
                <input type="hidden" name="operation" value="membership" />
                <input type="hidden" name="person_id" value={person.id} />
                <label>
                  Vínculo a encerrar ou substituir
                  <select name="previous_id" defaultValue="">
                    <option value="">Abrir outro vínculo</option>
                    {registry.memberships.filter((item) => item.person_id === person.id && !item.ends_on)
                      .map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </label>
                <label>
                  Categoria do vínculo
                  <select name="type_id" defaultValue="" required>
                    <option value="">Selecione</option>
                    <option value="end">Encerrar vínculo</option>
                    {registry.types.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
                  </select>
                </label>
                <label>Data de efeito<input name="effective" type="date" required /></label>
                <button className="action">Registrar mudança de vínculo</button>
              </form>
            )}
          </details>
        ))}
        </RegistrySection>

        <RegistrySection id="vinculos" count={registry.types.length} form={(
        <form className="identity-form" action={saveRegistryForm}>
          <input type="hidden" name="operation" value="category" />
          <label>Nome da categoria<input name="label" maxLength={80} required /></label>
          <button className="action">Cadastrar categoria</button>
        </form>
        )}>
          <ul className="match-list">{registry.types.map((type) => <li key={type.id}>{type.label}</li>)}</ul>
        </RegistrySection>

        <RegistrySection id="temporadas" count={registry.seasons.length} form={<SeasonForm />}>
        {registry.seasons.map((season) => (
          <details key={season.id}>
            <summary>{season.label}{season.archived ? " · arquivada" : ""}</summary>
            <SeasonForm season={season} />
          </details>
        ))}
        </RegistrySection>

        <RegistrySection id="adversarios" count={registry.opponents.length} form={<OpponentForm />}>
        {registry.opponents.map((opponent) => (
          <details key={opponent.id}>
            <summary>{opponent.name}{opponent.archived ? " · arquivado" : ""}</summary>
            <OpponentForm opponent={opponent} />
          </details>
        ))}
        </RegistrySection>
      </div>
    </AdminFrame>
  );
}
