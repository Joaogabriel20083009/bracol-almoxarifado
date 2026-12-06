import json, base64, io, time, re
from playwright.sync_api import sync_playwright
from PIL import Image
import os
os.makedirs('saida',exist_ok=True)
B='http://localhost:3123'
Image.new('RGB',(600,400),(40,90,160)).save('saida/foto.png')
fails=[]
def ok(c,m):
    print(('OK  ' if c else 'FALHA ')+m)
    if not c: fails.append(m)
with sync_playwright() as p:
    br=p.chromium.launch()
    errs=[]
    def nova(w=1280,h=800):
        c=br.new_context(viewport={'width':w,'height':h},accept_downloads=True)
        pg=c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
        pg.goto(B); return c,pg
    def entrar(pg,u,s):
        pg.fill('[name=usuario]',u); pg.fill('#login [name=senha]',s); pg.click('#login .btn'); pg.wait_for_selector('#eu .avatar')
    def api(pg,rota,metodo='GET',corpo=None):
        return pg.evaluate("async([r,m,b])=>{const x=await fetch('/api?r='+r,{method:m,headers:{'content-type':'application/json'},body:b&&JSON.stringify(b)});return [x.status, await x.json().catch(()=>null)]}",[rota,metodo,corpo])
    def aba(pg,a): pg.click(f'nav [data-aba={a}]'); pg.wait_for_timeout(250)
    def menu(pg,item): pg.click('#eu'); pg.click(f'[data-m={item}]')

    c,a=nova(); entrar(a,'admin','teste'); ok(True,'login administrador')
    a.wait_for_selector('#graficos .g-card'); a.screenshot(path='saida/resumo.png')
    menu(a,'usuarios')
    for nome,login,papel in [('Maria Operadora','maria','operador'),('Carlos Comum','carlos','leitor'),('Ana Chefe','ana','admin')]:
        a.click('[data-novo]'); a.fill('.g-form [name=nome]',nome); a.fill('.g-form [name=login]',login); a.fill('.g-form [name=senha]','senha12345')
        a.click(f'.niveis label:has([value={papel}])'); a.click('.g-form .btn:has-text("Criar usuário")')
        a.wait_for_selector(f'.g-lista small:has-text("@{login}")')
    lst={u['login']:u for u in api(a,'usuarios')[1]}
    ok([lst[k]['papel'] for k in ('maria','carlos','ana')]==['operador','leitor','admin'],'criação dos três níveis pela tela')
    a.click('.g-lista button:has-text("@ana")'); ok(a.is_checked('.niveis [value=admin]'),'edição de admin mostra nível correto')
    a.fill('.g-form [name=nome]','Ana Chefia'); a.click('.g-form .btn:has-text("Salvar alterações")'); a.wait_for_selector('.g-lista b:has-text("Ana Chefia")')
    ok({u['login']:u for u in api(a,'usuarios')[1]}['ana']['papel']=='admin','editar admin mantém o nível')
    a.wait_for_timeout(300); a.screenshot(path='saida/usuarios.png')
    a.click('.gestao .fechar')

    # perfil
    menu(a,'perfil'); a.set_input_files('.foto-area input','saida/foto.png'); a.wait_for_selector('.foto-area img.avatar')
    ok(a.locator('#eu img.avatar').count()==1,'foto aparece no cabeçalho')
    a.fill('[data-nome] [name=nome]','João Gabriel'); a.click('[data-nome] .btn'); a.wait_for_selector('.identidade strong:has-text("João Gabriel")')
    a.wait_for_timeout(300); a.screenshot(path='saida/perfil.png')
    a.click('[data-tirar]'); a.wait_for_selector('.foto-area span.avatar')
    ok(a.inner_text('#eu .avatar')=='JG' and api(a,'eu')[1]['foto'] is None,'remover foto volta às iniciais')
    a.set_input_files('.foto-area input','saida/foto.png'); a.wait_for_selector('.foto-area img.avatar')
    a.click('[data-s=aparencia]'); a.click('.opcao:has([value=escuro])'); a.click('.ficha:has([value=lancamentos])'); a.wait_for_timeout(500); a.screenshot(path='saida/aparencia-escuro.png')
    a.click('[data-s=acessibilidade]'); a.click('.opcao:has([value="115"])'); a.click('.chave'); a.wait_for_timeout(500); a.screenshot(path='saida/acess.png')
    a.click('[data-s=seguranca]'); a.fill('[name=atual]','teste'); a.fill('[name=nova]','curta'); ok(a.is_disabled('.form-senha .btn'),'senha curta bloqueada')
    a.fill('[name=nova]','novaSenha99'); a.fill('[name=repete]','novaSenha9'); ok(a.is_disabled('.form-senha .btn'),'confirmação diferente bloqueada')
    a.fill('[name=atual]','errada'); a.fill('[name=repete]','novaSenha99'); a.click('.form-senha .btn'); a.wait_for_selector('.recado.ruim.on')
    ok('incorreta' in a.inner_text('.recado'),'senha atual errada mostra erro')
    a.click('.com-olho .olho >> nth=1'); ok(a.get_attribute('[name=nova]','type')=='text','mostrar senha')
    a.fill('[name=atual]','teste'); a.screenshot(path='saida/seguranca.png'); a.click('.form-senha .btn'); a.wait_for_selector('.recado.on:has-text("sucesso")')
    a.click('.conf .fechar')
    menu(a,'sair'); a.wait_for_selector('#login:not([hidden])'); entrar(a,'admin','novaSenha99')
    e=api(a,'eu')[1]; ok((e['tema'],e['fonte'],e['aba_inicial'],e['sem_animacao'],e['nome'])==('escuro',115,'lancamentos',True,'João Gabriel') and e['foto'],'preferências persistem após sair e entrar; senha nova funciona')
    a.wait_for_selector('#f-lanc'); ok(True,'abre na tela inicial escolhida')

    # operador grava
    c2,o=nova(); entrar(o,'maria','senha12345'); aba(o,'lancamentos')
    antes=len(api(o,'dados')[1]['lancamentos'])
    o.fill('#f-lanc [name=codigo]','692173'); o.fill('#f-lanc [name=qtd]','2,5'); o.select_option('#f-lanc [name=motivo]',index=1); o.click('#f-lanc .btn')
    o.wait_for_selector('.autor:has-text("Maria Operadora")')
    d=api(o,'dados')[1]; ok(len(d['lancamentos'])==antes+1 and any(l['autor']=='Maria Operadora' and l['codigo']==692173 for l in d['lancamentos']),'operador grava lançamento com autoria')
    nid=[l['id'] for l in d['lancamentos'] if l['autor']=='Maria Operadora'][0]
    ok(api(o,'lancamento','DELETE',{'id':nid})[0]==403 and api(o,'usuarios')[0]==403 and api(o,'material','DELETE',{'codigo':77051})[0]==403 and api(o,'motivo','POST',{'nome':'x','antigo':d['motivos'][0]})[0]==403,'operador bloqueado no servidor')
    api(o,'lancamento','POST',{'data':'2026-12-01','codigo':77051,'qtd':'1','motivo':'','autor':'falso','criado_por_nome':'falso'})
    ok(not any(l['autor']=='falso' for l in api(o,'dados')[1]['lancamentos']),'autor não pode ser forjado pelo navegador')
    ok(o.locator('#b-excel').count()==0 and o.locator('#b-pdf').count()==1 and not o.locator('[data-a=editar]').first.is_visible(),'sem botão Excel; PDF continua; operador sem editar')
    # leitor
    c3,l=nova(390,844); entrar(l,'carlos','senha12345'); aba(l,'lancamentos')
    ok(not l.is_visible('#f-lanc') and api(l,'lancamento','POST',{'data':'2026-12-01','codigo':77051,'qtd':'1'})[0]==403,'usuário comum só consulta')
    ok(l.evaluate("fetch('/api?r=excel').then(r=>r.status)")!=200,'rota de Excel não existe mais')
    l.screenshot(path='saida/cel-lanc.png')
    menu(l,'perfil'); l.wait_for_timeout(300); l.screenshot(path='saida/cel-perfil.png')
    l.click('[data-s=acessibilidade]'); l.click('.opcao:has([value="130"])'); l.wait_for_timeout(500); l.screenshot(path='saida/cel-acess.png')
    l.click('.opcao:has([value="100"])'); l.click('.conf .fechar')
    l.click('#eu'); l.wait_for_timeout(300); l.screenshot(path='saida/cel-menu.png')
    ok(l.evaluate('document.documentElement.scrollWidth<=innerWidth'),'sem rolagem lateral no celular')

    # admin edita
    a.reload(); a.wait_for_selector('#f-lanc'); a.locator(f'[data-a=editar][data-id="{nid}"]').click(); a.fill('#f-lanc [name=qtd]','3'); a.click('#f-lanc .btn')
    a.wait_for_selector('small:has-text("editado por João Gabriel")'); ok(True,'edição registra quem editou, mantendo o autor')
    mot=d['motivos'][0]; usados=sum(1 for x in api(a,'dados')[1]['lancamentos'] if x['motivo']==mot)
    aba(a,'motivos'); a.locator('[data-a=editar-mot]').first.click(); a.fill('#f-mot [name=nome]','Motivo renomeado'); a.click('#f-mot .btn'); a.wait_for_selector('td:has-text("Motivo renomeado")')
    ok(sum(1 for x in api(a,'dados')[1]['lancamentos'] if x['motivo']=='Motivo renomeado')==usados,f'renomear motivo atualiza {usados} lançamentos')
    ok(api(a,'material','DELETE',{'codigo':692173})[0]==400,'material com lançamento não é excluído')
    api(a,'material','POST',{'codigo':999999,'grupo':1,'subgrupo':1,'descricao':'TESTE','custo':'1'})
    a.reload(); a.wait_for_selector('#eu .avatar'); aba(a,'cadastro'); a.fill('[data-f=busca]','999999'); a.click('[data-a=excluir-mat]'); a.wait_for_timeout(600)
    ok(not any(m['codigo']==999999 for m in api(a,'dados')[1]['materiais']),'administrador exclui material sem lançamento')

    # gráficos no escuro
    aba(a,'resumo'); a.wait_for_selector('#graficos .g-card'); a.screenshot(path='saida/resumo-escuro.png')
    # mais de 200 lançamentos
    a.evaluate("async()=>{for(let i=0;i<230;i++)await fetch('/api?r=lancamento',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({data:'2026-11-15',codigo:77051,qtd:'0,1'})})}")
    a.reload(); a.wait_for_selector('#f-lanc'); total=len(api(a,'dados')[1]['lancamentos'])
    ok(a.locator('#lista tbody tr').count()==total and total>200,f'lista mostra todos os {total} lançamentos')
    a.emulate_media(media='print'); a.evaluate("dispatchEvent(new Event('beforeprint'))"); a.pdf(path='saida/lancamentos.pdf',format='A4',print_background=True)
    ok(not errs,'sem erros de JavaScript '+str(errs[:3]))
    br.close()
print('FALHAS:',fails)
