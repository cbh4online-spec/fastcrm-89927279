import { describe, expect, it } from 'vitest';
import { extractZapiContent as decode, readableZapiMessage, safeZapiUrl, zapiContentPayload, zapiDatabaseType } from '../../../supabase/functions/_shared/zapiMessageContent';

describe('Z-API inbound content', () => {
  it('keeps text and link preview', () => {
    const r=decode({text:{message:'Olá',title:'Página',description:'Detalhe',url:'https://example.com',thumbnailUrl:'https://example.com/i.jpg'}});
    expect(r.content).toContain('Olá'); expect(r.content).toContain('Detalhe'); expect(r.attachments).toHaveLength(2);
  });
  it.each(['image','video','document'])('keeps %s caption and URL', kind => {
    const r=decode({[kind]:{caption:'Legenda',fileName:'teste', [`${kind}Url`]:'https://example.com/media'}});
    expect(r.content).toBe('Legenda'); expect(r.mediaUrl).toBe('https://example.com/media');
  });
  it('keeps audio ptt and view once flags', () => {const r=decode({audio:{audioUrl:'https://example.com/a.ogg',ptt:true,viewOnce:true}}); expect(r.details.ptt).toBe(true); expect(r.details.view_once).toBe(true);});
  it('keeps sticker media', () => {expect(decode({sticker:{stickerUrl:'https://example.com/s.webp'}}).mediaUrl).toContain('s.webp');});
  it('resolves reaction quote without inventing one', () => {
    expect(decode({reaction:{value:'👍',referencedMessage:{messageId:'m1'}}},'Original').content).toBe('Reagiu 👍 a «Original»');
    expect(decode({reaction:{value:'👍',referencedMessage:{messageId:'m1'}}}).content).toContain('(m1)');
  });
  it('preserves poll options and supplied votes', () => {
    const r=decode({poll:{question:'Quando?',options:[{name:'Hoje',votes:2},{name:'Amanhã'}]}});
    expect(r.messageType).toBe('poll'); expect(r.content).toContain('Hoje — 2 votos'); expect(r.content).toContain('Amanhã');
  });
  it('preserves poll vote without pretending it is a total', () => {const r=decode({pollVote:{pollMessageId:'p1',options:[{name:'Hoje'}]}});expect(r.details.reference_message_id).toBe('p1');expect(r.content).toContain('Hoje');});
  it('identifies edited content', () => {const r=decode({isEdit:true,text:{message:'Novo'}});expect(r.content).toBe('Novo');expect(r.details.edited).toBe(true);});
  it('identifies revoke', () => {expect(decode({notification:'REVOKE'}).content).toBe('Mensagem apagada');});
  it('renders group participant event', () => {expect(decode({notification:'GROUP_PARTICIPANT_ADD',notificationParameters:['351912345678']}).content).toBe('351912345678 entrou no grupo');});
  it('keeps unknown notification type visible', () => {expect(decode({notification:'NEW_EVENT'}).content).toContain('NEW_EVENT');});
  it('renders contact name and phone', () => {expect(decode({contact:{displayName:'Ana',phones:['351912345678']}}).content).toContain('Ana\n351912345678');});
  it('renders location with map link', () => {expect(decode({location:{latitude:38,longitude:-9,address:'Lisboa'}}).attachments[0].url).toContain('google.com/maps');});
  it('renders selected buttons and lists', () => {expect(decode({buttonsResponseMessage:{message:'Sim'}}).content).toBe('Sim');expect(decode({listResponseMessage:{title:'Opção',message:'Escolhida'}}).content).toContain('Escolhida');});
  it('renders event details', () => {const r=decode({event:{name:'Reunião',scheduleTime:1716915653}});expect(r.content).toContain('Reunião');expect(r.content).toContain('2024-');});
  it('does not invent view once media', () => {expect(decode({viewOnce:true}).messageType).toBe('view_once');expect(decode({viewOnce:true}).mediaUrl).toBeNull();});
  it('shows unknown content type', () => {expect(decode({newContent:{a:1},type:'ReceivedCallback'}).content).toContain('newContent');});
  it('does not reconstruct missing historical payload', () => {const r=readableZapiMessage({content:'[Mensagem não suportada]',metadata:{source:'zapi'}});expect(r.messageType).toBe('unknown');expect(r.content).toContain('original não guardado');});
  it('uses attachment kind when legacy message type was text', () => {expect(readableZapiMessage({content:'[Áudio]',message_type:'text',attachments:[{type:'audio',url:'https://example.com/a'}]}).messageType).toBe('audio');});
  it('gives the same decoded content for UI and MCP', () => {const raw={reaction:{value:'❤️',referencedMessage:{messageId:'m1'}}};const r=readableZapiMessage({metadata:{zapi_content_payload:raw,zapi_reference_text:'Texto'}});expect(r.content).toBe(decode(raw,'Texto').content);});
  it('redacts credentials before preserving original content', () => {const raw=zapiContentPayload({text:{message:'ok',token:'private'},instanceToken:'secret',webhook_secret:'secret'});expect(raw).toEqual({text:{message:'ok'}});});
  it('keeps existing database message types', () => {expect(zapiDatabaseType('poll')).toBe('system');expect(zapiDatabaseType('sticker')).toBe('image');expect(zapiDatabaseType('contact')).toBe('contact_card');});
  it('rejects active or credential-bearing URLs', () => {expect(safeZapiUrl('javascript:alert(1)')).toBeNull();expect(safeZapiUrl('https://user:password@example.com')).toBeNull();});
});