import {useQuery} from '@tanstack/react-query';
import {useServerFn} from '@tanstack/react-start';
import {useAuth} from '@/lib/AuthContext';
import {fetchRows} from '@/lib/supabaseRows';

export default function SupabaseRows({table, title}) {
  const {user,isLoadingAuth}=useAuth();
  const allowed=!isLoadingAuth && user?.role==='admin';
  const load=useServerFn(fetchRows);
  const {data=[],isPending,isError,refetch}=useQuery({queryKey:['supabase',user?.id,table],queryFn:()=>load({data:{table}}),enabled:allowed,retry:false});
  if(!allowed) return null;
  const columns=Object.keys(data[0] || {});
  return <section className="mt-6 min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
    <h2 className="mb-4 text-xl font-semibold">{title}</h2>
    {isPending ? <p role="status">Loading…</p> : isError ? <p role="alert">Unable to load records. <button className="underline" onClick={()=>refetch()}>Try again</button></p> : !data.length ? <p>No records yet.</p> :
      <div className="overflow-x-auto rounded-md border"><table className="w-full text-left text-sm">
        <thead><tr>{columns.map(key=><th className="whitespace-nowrap p-3 capitalize" key={key}>{key.replaceAll('_',' ')}</th>)}</tr></thead>
        <tbody>{data.map((row,i)=><tr key={row.id??i} className="border-t">{columns.map(key=><td key={key} className="min-w-32 max-w-sm break-words p-3 align-top">{row[key]==null?'—':typeof row[key]==='object'?JSON.stringify(row[key]):String(row[key])}</td>)}</tr>)}</tbody>
      </table></div>}
  </section>;
}