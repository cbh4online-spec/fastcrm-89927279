import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { useProductCatalog } from '@/hooks/useProductCatalog';
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('@/contexts/WorkspaceContext', () => ({ useWorkspace: () => ({ currentWorkspace: { id: 'ws' } }) }));
beforeEach(() => { mocks.rpc.mockReset(); });
function setup() {
  const qc = new QueryClient({defaultOptions:{queries:{retry:false}}});
  const wrapper = ({children}: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  return { qc, ...renderHook(() => { const queries = useProductCatalog({},1,25,true,true); return {...queries, pageQuery: {...queries.pageQuery}}; }, {wrapper}) };
}
it('retains loaded rows while refreshing the page', async () => {
  const page = {items:[{id:'p', name:'Product'}], total:1};
  mocks.rpc.mockImplementation(async (_name, args) => ({data: args.p_mode==='page' ? page : {},error:null}));
  const {result,qc}=setup();
  await waitFor(()=>expect(result.current.pageQuery.isSuccess).toBe(true));
  let finish: Function;
  mocks.rpc.mockImplementation((_name,args)=>args.p_mode==='page' ? new Promise(resolve=>{finish=resolve}) : Promise.resolve({data:{},error:null}));
  act(()=>{void qc.invalidateQueries({queryKey:['products','ws','catalog-page']})});
  await waitFor(()=>expect(result.current.pageQuery.isFetching).toBe(true));
  expect(result.current.pageQuery.isLoading).toBe(false);
  expect(result.current.pageQuery.data.items).toHaveLength(1);
  await act(async()=>{finish({data:page,error:null})});
});
it('does not start summaries before the first page is available',async()=>{
  let finish: Function;
  mocks.rpc.mockImplementation((_name,args)=>args.p_mode==='page' ? new Promise(resolve=>{finish=resolve}) : Promise.resolve({data:{},error:null}));
  const {result}=setup();
  await waitFor(()=>expect(result.current.pageQuery.isFetching).toBe(true));
  expect(mocks.rpc.mock.calls.some(([,args])=>args.p_mode==='summary')).toBe(false);
  await act(async()=>{finish({data:{items:[],total:0},error:null})});
  await waitFor(()=>expect(mocks.rpc.mock.calls.some(([,args])=>args.p_mode==='summary')).toBe(true));
});
it('does not automatically retry a database timeout',async()=>{
  mocks.rpc.mockImplementation(async(_name,args)=>args.p_mode==='page' ? {error:{code:'57014',message:'timeout'}} : {data:{},error:null});
  const {result}=setup();
  await waitFor(()=>expect(result.current.pageQuery.isError).toBe(true));
  expect(mocks.rpc.mock.calls.filter(([,args])=>args.p_mode==='page')).toHaveLength(1);
});
