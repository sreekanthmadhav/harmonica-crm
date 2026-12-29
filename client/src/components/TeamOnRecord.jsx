import { Avatar } from './ui.jsx';

/** Everyone else working this customer (brought in by a handed-over call): technical team, managers, CTO, CEO. */
export default function TeamOnRecord({ record, plain = false }) {
  const team = (record?.team || []).filter((u) => u && u._id && String(u._id) !== String(record.owner?._id || record.owner));
  if (!team.length) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 ${plain ? '' : 'ml-auto text-[12px] text-neutral-500'}`} title={team.map((u) => `${u.name}${u.title ? ` (${u.title})` : ''}`).join(', ')}>
      {!plain && 'Also on it:'}
      <span className="flex -space-x-1.5">{team.map((u) => <Avatar key={u._id} user={u} size={20} />)}</span>
      {plain && <span className="text-[12.5px]">{team.map((u) => u.name.split(' ')[0]).join(', ')}</span>}
    </span>
  );
}
