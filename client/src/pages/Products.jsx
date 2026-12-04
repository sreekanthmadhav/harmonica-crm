import ListPage from '../components/ListPage.jsx';
import { productFields } from '../lib/schemas.js';
import { Badge } from '../components/ui.jsx';
import { inr, titleCase } from '../lib/format.js';

const TYPE = { software: 'bg-blue-50 text-blue-700 border-blue-200', device: 'bg-neutral-900 text-white border-neutral-900', subscription: 'bg-brand-50 text-brand-700 border-brand-100', service: 'bg-amber-50 text-amber-700 border-amber-200' };

export default function Products() {
  return (
    <ListPage
      title="Products & services"
      kicker="Grow"
      subtitle="Products, plans and services for deal quotes. Each company has its own list."
      endpoint="/products"
      resource="products"
      createLabel="New product"
      fields={productFields}
      defaults={{ type: 'device', billingCycle: 'one_time', active: true, taxPct: 18, unit: 'unit' }}
      filters={[{ key: 'type', label: 'Type', options: ['device', 'software', 'subscription', 'service'] }, { key: 'active', label: 'Active', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] }]}
      columns={[
        { key: 'sku', label: 'SKU', render: (r) => <span className="font-mono text-[12px]">{r.sku}</span>, csv: (r) => r.sku },
        { key: 'name', label: 'Product / service', render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-[12px] text-neutral-500 line-clamp-1">{r.description}</div></div>, csv: (r) => r.name },
        { key: 'type', label: 'Type', render: (r) => <Badge className={TYPE[r.type]}>{r.type}</Badge>, csv: (r) => r.type },
        { key: 'category', label: 'Category' },
        { key: 'price', label: 'Price', className: 'text-right font-medium', render: (r) => (!r.price ? <span className="text-neutral-400 font-normal">On request</span> : <span>{inr(r.price)}{r.billingCycle !== 'one_time' && <span className="text-neutral-400 font-normal"> / {titleCase(r.billingCycle).replace('ly', '').toLowerCase()}</span>}</span>), csv: (r) => r.price },
        { key: 'active', label: 'Status', render: (r) => (r.active ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge> : <Badge>Inactive</Badge>), csv: (r) => r.active },
      ]}
    />
  );
}
