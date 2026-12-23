var e={subject:`Assunto`,preview_text:`Preview Text`,from_name:`Nome do Remetente`,cta:`CTA`,content:`Conteúdo`,template:`Template`,send_time:`Horário de Envio`},t={open_rate:`Taxa de Abertura`,click_rate:`Taxa de Cliques`,conversion_rate:`Taxa de Conversão`,revenue_attributed:`Receita Atribuída`},n={draft:`Rascunho`,in_review:`Em Revisão`,ready_to_send:`Pronta`,scheduled:`Agendada`,sending:`A Enviar`,sent:`Enviada`,paused:`Pausada`,cancelled:`Cancelada`,failed:`Falhou`},r={draft:`bg-muted text-muted-foreground`,in_review:`bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200`,ready_to_send:`bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200`,scheduled:`bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200`,sending:`bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200`,sent:`bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200`,paused:`bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200`,cancelled:`bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200`,failed:`bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200`},i={pending:`Pendente`,sent:`Enviado`,delivered:`Entregue`,opened:`Aberto`,clicked:`Clicado`,bounced:`Devolvido`,complained:`Spam`,unsubscribed:`Cancelado`,failed:`Falhou`},a=[{value:`general`,label:`Geral`},{value:`newsletter`,label:`Newsletter`},{value:`promotional`,label:`Promocional`},{value:`transactional`,label:`Transacional`},{value:`welcome`,label:`Boas-vindas`}];function o(e){let t=e.totalRecipients||1,n=e.deliveredCount||0;return{totalRecipients:e.totalRecipients,sentCount:e.sentCount,deliveredCount:e.deliveredCount,openedCount:e.openedCount,clickedCount:e.clickedCount,bouncedCount:e.bouncedCount,complainedCount:e.complainedCount,unsubscribedCount:e.unsubscribedCount,deliveryRate:t>0?n/e.sentCount*100:0,openRate:n>0?e.openedCount/n*100:0,clickRate:n>0?e.clickedCount/n*100:0,bounceRate:t>0?e.bouncedCount/e.sentCount*100:0,unsubscribeRate:n>0?e.unsubscribedCount/n*100:0}}var s=[{name:`Simples`,description:`Template limpo e minimalista`,category:`general`,bodyHtml:`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h1 style="color: #1a1a1a;">{{subject}}</h1>
  <p>Olá {{primeiro_nome}},</p>
  <p>{{conteudo}}</p>
  <p style="margin-top: 30px;">Com os melhores cumprimentos,<br>{{empresa_nome}}</p>
</body>
</html>`},{name:`Newsletter`,description:`Template para newsletters regulares`,category:`newsletter`,bodyHtml:`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 0; background-color: #f5f5f5;">
  <div style="background-color: #1a1a1a; padding: 20px; text-align: center;">
    <h1 style="color: #fff; margin: 0;">{{empresa_nome}}</h1>
  </div>
  <div style="background-color: #fff; padding: 30px;">
    <h2 style="color: #1a1a1a;">{{subject}}</h2>
    <p>Olá {{primeiro_nome}},</p>
    <p>{{conteudo}}</p>
  </div>
  <div style="background-color: #f0f0f0; padding: 20px; text-align: center; font-size: 12px; color: #666;">
    <p>{{empresa_nome}} | {{empresa_endereco}}</p>
    <p><a href="{{unsubscribe_url}}" style="color: #666;">Cancelar subscrição</a></p>
  </div>
</body>
</html>`},{name:`Promocional`,description:`Template para ofertas e promoções`,category:`promotional`,bodyHtml:`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 0;">
  <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
    <h1 style="color: #fff; margin: 0; font-size: 28px;">{{subject}}</h1>
  </div>
  <div style="background-color: #fff; padding: 30px; text-align: center;">
    <p style="font-size: 18px;">Olá {{primeiro_nome}},</p>
    <p style="font-size: 16px;">{{conteudo}}</p>
    <a href="{{cta_url}}" style="display: inline-block; background-color: #667eea; color: #fff; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; font-weight: bold;">{{cta_texto}}</a>
  </div>
  <div style="padding: 20px; text-align: center; font-size: 12px; color: #666;">
    <p><a href="{{unsubscribe_url}}" style="color: #666;">Cancelar subscrição</a></p>
  </div>
</body>
</html>`},{name:`Boas-vindas`,description:`Template para novos contactos`,category:`welcome`,bodyHtml:`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="text-align: center; padding: 30px 0;">
    <h1 style="color: #10b981; margin: 0;">🎉 Bem-vindo!</h1>
  </div>
  <div style="background-color: #f0fdf4; padding: 30px; border-radius: 10px;">
    <p style="font-size: 18px;">Olá {{primeiro_nome}},</p>
    <p>Estamos muito felizes por te ter connosco!</p>
    <p>{{conteudo}}</p>
    <p style="margin-top: 30px;">Se tiveres alguma questão, não hesites em contactar-nos.</p>
  </div>
  <div style="padding: 20px; text-align: center; font-size: 12px; color: #666;">
    <p>{{empresa_nome}}</p>
    <p><a href="{{unsubscribe_url}}" style="color: #666;">Cancelar subscrição</a></p>
  </div>
</body>
</html>`}];export{e as a,o as c,t as i,n,i as o,s as r,a as s,r as t};