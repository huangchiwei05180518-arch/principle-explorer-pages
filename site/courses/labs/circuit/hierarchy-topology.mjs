// One scoped probe mapping for the CMOS model and net browser.
export function probeAliases(netlist){
 const paths=new Map(netlist.gates.filter(n=>n.op!=='ZERO').map(n=>[n.id,n.id]));
 for(const [scope,ports] of netlist.scopePorts)if(scope!=='tree')
  for(const [key,net] of ports.outputs)
   if(paths.has(net))paths.set(scope+'.'+key,net);
 return paths;
}
