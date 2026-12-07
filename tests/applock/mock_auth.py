import json, http.server, urllib.parse
LOG=[]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); q=dict(urllib.parse.parse_qsl(u.query)); a=q.get('action'); cb=q.get('callback','cb')
        if u.path=='/log': self.send_response(200); self.end_headers(); self.wfile.write(json.dumps(LOG).encode()); return
        LOG.append({k:v for k,v in q.items() if k in('action','check','app','step','op')})
        me={'role':'owner','uid':'owner','code':'owner','name':'Owner','perms':['admin'],'scope':'*'}
        if a=='login': d={'auth':'totp','pt':'PT1','name':'Owner'}
        elif a=='auth2': d={**me,'token':'tok_owner'}
        elif a=='it' and q.get('op')=='authList': d={'methods':{'pin':'PIN','totp':'Authenticator'},'rows':[]}
        elif a=='it': d={}
        elif a=='authList': d={'methods':{'pin':'PIN','totp':'Authenticator'},'rows':[]}
        elif a=='devUnlock': d={**me,'token':'tok_owner'}
        elif a=='devReg': d={'allowed':True} if q.get('check') else {'id':'o_1','secret':'s'*64,'name':'Owner','username':'owner'}
        else:
            import urllib.request as R
            qq=dict(q); qq['t']='tok_owner'
            raw=R.urlopen('http://127.0.0.1:8798/functions/v1/backoffice?'+urllib.parse.urlencode(qq)).read().decode()
            b=raw.encode(); self.send_response(200); self.send_header('content-type','application/javascript'); self.end_headers(); self.wfile.write(b); return
        b=(cb+'('+json.dumps({'ok':True,'data':d})+')').encode()
        self.send_response(200); self.send_header('content-type','application/javascript'); self.end_headers(); self.wfile.write(b)
    do_POST=do_GET
http.server.ThreadingHTTPServer(('127.0.0.1',8797),H).serve_forever()
