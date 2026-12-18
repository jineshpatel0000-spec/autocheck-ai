const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
export function getToken(){ if(typeof window==='undefined') return ''; return localStorage.getItem('autocheck_token') || ''; }
export async function api(path:string, options:RequestInit={}){
  const headers = new Headers(options.headers || {}); const token=getToken();
  if(token) headers.set('Authorization',`Bearer ${token}`);
  if(options.body && !(options.body instanceof FormData)) headers.set('Content-Type','application/json');
  const res=await fetch(`${API}${path}`,{...options,headers});
  if(!res.ok){ const body=await res.json().catch(()=>({detail:'Request failed'})); throw new Error(body.detail || 'Request failed'); }
  return res;
}
export {API};
