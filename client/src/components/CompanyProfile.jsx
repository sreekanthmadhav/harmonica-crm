import { Drawer, Badge } from './ui.jsx';
import { CompanyMark } from './CompanySwitcher.jsx';

const List = ({ items }) => (items?.length ? <ul className="list-disc pl-4 space-y-0.5">{items.map((x) => <li key={x}>{x}</li>)}</ul> : null);

function Block({ title, children }) {
  if (!children) return null;
  return (
    <div>
      <div className="kicker mb-1.5">{title}</div>
      <div className="text-[13px] text-neutral-700 leading-relaxed">{children}</div>
    </div>
  );
}

function Persona({ p, color }) {
  const rows = [['Goals', p.goals], ['Pains', p.pains], ['Buying triggers', p.triggers], ['Where to reach them', p.channels], ['Objections', p.objections]];
  return (
    <div className="rounded-xl border border-neutral-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-neutral-100" style={{ boxShadow: `inset 3px 0 0 ${color}` }}>
        <div className="font-semibold text-[14px]">{p.name}</div>
        <div className="text-[12px] text-neutral-500">{p.role} · {p.segment}</div>
      </div>
      <div className="px-4 py-3 grid sm:grid-cols-2 gap-x-5 gap-y-2.5 text-[12.5px] text-neutral-700">
        {rows.map(([label, items]) => items?.length ? (
          <div key={label}><div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-0.5">{label}</div><List items={items} /></div>
        ) : null)}
        <div className="sm:col-span-2 rounded-lg bg-neutral-50 px-3 py-2">
          <span className="font-semibold">Offer: </span>{p.offer}
          {p.firstStep && <><br /><span className="font-semibold">First step: </span>{p.firstStep}</>}
        </div>
      </div>
    </div>
  );
}

/** Read-only view of a company's business and customer profile (Company.profile). */
export default function CompanyProfile({ company, onClose }) {
  const p = company?.profile || {};
  const has = Object.keys(p).length > 0;
  return (
    <Drawer open={Boolean(company)} onClose={onClose} title={`${company?.name}: business profile`} subtitle="Customers, personas and the plan for marketing, sales and product" width="max-w-3xl">
      {!has ? <div className="text-sm text-neutral-500">No profile yet.</div> : (
        <div className="space-y-6">
          <div className="flex items-start gap-3">
            <CompanyMark company={company} size={44} />
            <p className="text-[13.5px] text-neutral-700 leading-relaxed">{p.summary}</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Block title="How it makes money">{p.businessModel}</Block>
            <Block title="How customers buy">{p.howTheyBuy}</Block>
          </div>
          {p.twoSided && <Block title="Two-sided business">{p.twoSided}</Block>}
          {p.openDecision && <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900"><span className="font-semibold">Decision needed: </span>{p.openDecision}</div>}

          <Block title="Customer segments">
            <div className="grid sm:grid-cols-2 gap-2">
              {(p.segments || []).map((s) => <div key={s.name} className="rounded-lg border border-neutral-200 px-3 py-2"><div className="font-medium text-[13px]">{s.name}</div><div className="text-[12px] text-neutral-500">{s.description}</div></div>)}
            </div>
          </Block>

          <div>
            <div className="kicker mb-2">Customer personas</div>
            <div className="space-y-3">{(p.personas || []).map((x) => <Persona key={x.key} p={x} color={company.brandColor} />)}</div>
          </div>

          <Block title="Customer journey">
            <div className="flex flex-wrap items-center gap-1">
              {(p.journey || []).map((step, i) => <span key={step} className="inline-flex items-center gap-1"><Badge>{step}</Badge>{i < p.journey.length - 1 && <span className="text-neutral-300">›</span>}</span>)}
            </div>
          </Block>

          {p.returningCustomers && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
              <div className="kicker mb-1 !text-emerald-700">Returning customers</div>
              <div className="text-[13px] text-neutral-700 mb-1.5">{p.returningCustomers.definition}</div>
              <div className="text-[13px] text-neutral-700"><List items={p.returningCustomers.treatment} /></div>
            </div>
          )}

          <Block title="Cross-sell inside the group"><List items={p.crossSell} /></Block>

          <div className="grid md:grid-cols-3 gap-4">
            <Block title="Marketing: to do"><List items={p.marketing} /></Block>
            <Block title="Sales: to do"><List items={p.sales} /></Block>
            <Block title="Product: to do"><List items={p.product} /></Block>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Block title="Numbers to track"><List items={p.kpis} /></Block>
            <Block title="Website fixes noticed"><List items={p.websiteFixes} /></Block>
          </div>
          <div className="text-[11.5px] text-neutral-400">Facts are from the company website (Dec 2026); the to-do lists are recommendations. Full text: docs/business-profiles in the code repository.</div>
        </div>
      )}
    </Drawer>
  );
}
