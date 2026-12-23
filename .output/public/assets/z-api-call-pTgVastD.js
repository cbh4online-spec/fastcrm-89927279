var e=class{constructor(){this.listeners=new Map}on(e,t){return this.listeners.has(e)||this.listeners.set(e,new Set),this.listeners.get(e).add(t),this}off(e,t){var n;return(n=this.listeners.get(e))==null||n.delete(t),this}emit(e,...t){let n=this.listeners.get(e);if(n)for(let r of n)try{r(...t)}catch(t){console.error(`[ZAPICall] Event listener error (${String(e)}):`,t)}}removeAllListeners(){this.listeners.clear()}},t=1e3,n=3e4,r=25e3,i=class{constructor(e,n,r){this.ws=null,this.reconnectMs=t,this.reconnectTimer=null,this.pingTimer=null,this.destroyed=!1,this.onJson=()=>{},this.onBinary=()=>{},this.onConnectionChange=()=>{},this.baseUrl=e,this.instanceId=n,this.getToken=r}buildUrl(e){let t=new URL(this.baseUrl);return t.protocol=t.protocol===`https:`?`wss:`:`ws:`,t.pathname=`/ws/call`,t.searchParams.set(`instance`,this.instanceId),t.searchParams.set(`token`,e),t.toString()}async connect(){if(this.destroyed)return;this.cleanup();let e;try{e=await this.getToken()}catch(e){console.warn(`[ZAPICall] Failed to get token:`,e),this.scheduleReconnect();return}if(this.destroyed)return;let n=this.buildUrl(e);console.log(`[ZAPICall] Connecting to`,n);let r=new WebSocket(n);r.binaryType=`arraybuffer`,this.ws=r,r.onopen=()=>{console.log(`[ZAPICall] WebSocket connected`),this.reconnectMs=t,this.onConnectionChange(!0),this.startPing()},r.onmessage=e=>{if(typeof e.data==`string`)try{let t=JSON.parse(e.data);console.log(`[ZAPICall] <<`,t.type,t),this.onJson(t)}catch{}else e.data instanceof ArrayBuffer&&this.onBinary(e.data)},r.onclose=e=>{if(console.log(`[ZAPICall] WebSocket closed:`,e.code,e.reason),this.stopPing(),this.onConnectionChange(!1),e.code===4001){console.warn(`[ZAPICall] Invalid credentials (4001), not reconnecting`);return}this.scheduleReconnect()},r.onerror=e=>{console.warn(`[ZAPICall] WebSocket error:`,e)}}send(e){this.ws?.readyState===WebSocket.OPEN&&this.ws.send(e)}sendJson(e){this.send(JSON.stringify(e))}isConnected(){return this.ws?.readyState===WebSocket.OPEN}destroy(){this.destroyed=!0,this.cleanup(),this.reconnectTimer&&=(clearTimeout(this.reconnectTimer),null)}cleanup(){this.stopPing(),this.ws&&=(this.ws.onopen=null,this.ws.onmessage=null,this.ws.onclose=null,this.ws.onerror=null,(this.ws.readyState===WebSocket.OPEN||this.ws.readyState===WebSocket.CONNECTING)&&this.ws.close(),null)}scheduleReconnect(){this.destroyed||(this.reconnectTimer=setTimeout(()=>{this.connect()},this.reconnectMs),this.reconnectMs=Math.min(this.reconnectMs*2,n))}startPing(){this.pingTimer=setInterval(()=>{this.sendJson({type:`ping`})},r)}stopPing(){this.pingTimer&&=(clearInterval(this.pingTimer),null)}};function a(e){let t=new Float32Array(e.length);for(let n=0;n<e.length;n++)t[n]=e[n]*30517578125e-15;return t}function o(e){let t=new Int16Array(e.length);for(let n=0;n<e.length;n++){let r=e[n]*32767;t[n]=r>32767?32767:r<-32768?-32768:r|0}return t}function s(e){if(e.length===0)return 0;let t=0;for(let n=0;n<e.length;n++)t+=e[n]*e[n];return Math.sqrt(t/e.length)}var c=.04,l=.25,u=320,d=`
class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = new Float32Array(${u});
    this._pos = 0;
  }
  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const samples = input[0];
    for (let i = 0; i < samples.length; i++) {
      this._buffer[this._pos++] = samples[i];
      if (this._pos >= ${u}) {
        this.port.postMessage({ pcm: this._buffer.slice(0, this._pos) });
        this._pos = 0;
      }
    }
    return true;
  }
}
registerProcessor('mic-processor', MicProcessor);
`,f=class{constructor(e=16e3,t,n){this.playbackCtx=null,this.micCtx=null,this.micStream=null,this.micWorkletNode=null,this.micProcessor=null,this.micSource=null,this.nextPlayTime=0,this.destroyed=!1,this.gainNode=null,this.onMicData=()=>{},this.onAudioLevel=()=>{},this.playLogCount=0,this.sampleRate=e,this.inputDeviceId=t,this.outputDeviceId=n}playPcm(e){if(this.destroyed||e.byteLength===0)return;if(!this.playbackCtx){let e={sampleRate:this.sampleRate};this.outputDeviceId&&(e.sinkId=this.outputDeviceId),this.playbackCtx=new AudioContext(e),this.nextPlayTime=this.playbackCtx.currentTime,this.gainNode=this.playbackCtx.createGain(),this.gainNode.gain.value=1,this.gainNode.connect(this.playbackCtx.destination)}this.playbackCtx.state===`suspended`&&this.playbackCtx.resume(),this.playLogCount++,(this.playLogCount<=3||this.playLogCount%500==0)&&console.log(`[AudioEngine] playPcm #${this.playLogCount} bytes=${e.byteLength} sampleRate=${this.sampleRate}`);let t=a(new Int16Array(e)),n=s(t);this.onAudioLevel(n);let r=this.playbackCtx.createBuffer(1,t.length,this.sampleRate);r.getChannelData(0).set(t);let i=this.playbackCtx.createBufferSource();i.buffer=r,i.connect(this.gainNode||this.playbackCtx.destination);let o=this.playbackCtx.currentTime;(this.nextPlayTime<o||this.nextPlayTime-o>l)&&(this.nextPlayTime=o+c),i.start(this.nextPlayTime),this.nextPlayTime+=r.duration}async startMic(){if(this.destroyed||this.micStream)return;let e={sampleRate:this.sampleRate,channelCount:1,echoCancellation:!0,noiseSuppression:!0,autoGainControl:!0};if(this.inputDeviceId&&(e.deviceId={exact:this.inputDeviceId}),this.micStream=await navigator.mediaDevices.getUserMedia({audio:e}),this.micCtx=new AudioContext({sampleRate:this.sampleRate}),this.micSource=this.micCtx.createMediaStreamSource(this.micStream),typeof AudioWorkletNode<`u`&&this.micCtx.audioWorklet)try{let e=new Blob([d],{type:`application/javascript`}),t=URL.createObjectURL(e);await this.micCtx.audioWorklet.addModule(t),URL.revokeObjectURL(t),this.micWorkletNode=new AudioWorkletNode(this.micCtx,`mic-processor`),this.micWorkletNode.port.onmessage=e=>{if(this.destroyed)return;let t=e.data.pcm,n=o(t);this.onMicData(n.buffer)},this.micSource.connect(this.micWorkletNode),this.micWorkletNode.connect(this.micCtx.destination),console.log(`[AudioEngine] Mic started with AudioWorklet`);return}catch(e){console.warn(`[AudioEngine] AudioWorklet failed, falling back to ScriptProcessor:`,e)}this.micProcessor=this.micCtx.createScriptProcessor(4096,1,1),this.micProcessor.onaudioprocess=e=>{if(this.destroyed)return;let t=o(e.inputBuffer.getChannelData(0));this.onMicData(t.buffer)},this.micSource.connect(this.micProcessor),this.micProcessor.connect(this.micCtx.destination),console.log(`[AudioEngine] Mic started with ScriptProcessor (fallback)`)}stopMic(){if(this.micWorkletNode&&=(this.micWorkletNode.disconnect(),null),this.micProcessor&&=(this.micProcessor.disconnect(),null),this.micSource&&=(this.micSource.disconnect(),null),this.micStream){for(let e of this.micStream.getTracks())e.stop();this.micStream=null}this.micCtx&&=(this.micCtx.close().catch(()=>{}),null)}resume(){this.playbackCtx||(this.playbackCtx=new AudioContext({sampleRate:this.sampleRate}),this.nextPlayTime=this.playbackCtx.currentTime),this.playbackCtx.state===`suspended`&&this.playbackCtx.resume()}destroy(){this.destroyed=!0,this.stopMic(),this.playbackCtx&&=(this.playbackCtx.close().catch(()=>{}),null),this.gainNode=null}},p=100,m=`avc1.42001E`,h=5,g=class{constructor(){this.canvas=null,this.ctx=null,this.localVideo=null,this.localStream=null,this.captureCanvas=null,this.captureCtx=null,this.tempCanvas=null,this.tempCtx=null,this.captureInterval=null,this.h264Decoder=null,this.h264ErrorCount=0,this.orientationMap=new Map,this.onCameraFrame=null,this.onEncodedCameraFrame=null,this.h264Encoder=null,this.encoderKeyFrameInterval=3e3,this.lastKeyFrameTs=0,this.h264NeedKeyFrame=!1,this.h264GotKeyFrame=!1,this.h264FrameIndex=0}setRemoteCanvas(e){this.canvas=e,this.ctx=e.getContext(`2d`)}renderFrame(e){if(!this.canvas||!this.ctx)return;let{width:t,height:n,data:r,orientation:i,format:a,isKeyFrame:o,timestamp:s}=e;if(!(t<=0||n<=0)){if(a===p){this.decodeH264Frame(r,t,n,i,o,s);return}this.renderNV12Frame(r,t,n,i)}}decodeH264Frame(e,t,n,r,i,a){if(e.byteLength===0)return;if(!this.h264GotKeyFrame){if(!i)return;this.h264GotKeyFrame=!0}if(!this.h264Decoder||this.h264Decoder.state===`closed`){if(this.h264ErrorCount>=h||(this.h264Decoder=this.createH264Decoder(),!this.h264Decoder)||(this.h264GotKeyFrame=!1,!i))return;this.h264GotKeyFrame=!0}this.h264FrameIndex++;let o=this.h264FrameIndex*66666;this.orientationMap.set(o,r);try{this.h264Decoder.decode(new EncodedVideoChunk({type:i?`key`:`delta`,timestamp:o,data:e}))}catch{this.h264ErrorCount++,this.h264GotKeyFrame=!1}}createH264Decoder(){if(typeof globalThis.VideoDecoder!=`function`)return null;try{let e=new VideoDecoder({output:e=>{try{if(!this.canvas||!this.ctx){e.close();return}let t=this.orientationMap.get(e.timestamp)??1;this.orientationMap.delete(e.timestamp);let n=e.codedWidth,r=e.codedHeight,i=t===2||t===4,a=i?r:n,o=i?n:r;(this.canvas.width!==a||this.canvas.height!==o)&&(this.canvas.width=a,this.canvas.height=o),this.ctx.save(),t===2?(this.ctx.translate(a,0),this.ctx.rotate(Math.PI/2)):t===3?(this.ctx.translate(a,o),this.ctx.rotate(Math.PI)):t===4&&(this.ctx.translate(0,o),this.ctx.rotate(-Math.PI/2)),this.ctx.drawImage(e,0,0),this.ctx.restore()}finally{e.close()}},error:()=>{this.h264ErrorCount++,this.orientationMap.clear()}});return e.configure({codec:m,optimizeForLatency:!0}),this.h264ErrorCount=0,e}catch{return null}}renderNV12Frame(e,t,n,r){if(!this.canvas||!this.ctx)return;let i=r===2||r===4,a=i?n:t,o=i?t:n;if((this.canvas.width!==a||this.canvas.height!==o)&&(this.canvas.width=a,this.canvas.height=o),typeof globalThis.VideoFrame==`function`)try{let i=new globalThis.VideoFrame(new Uint8Array(e),{format:`NV12`,codedWidth:t,codedHeight:n,timestamp:0});this.ctx.save(),r===2?(this.ctx.translate(a,0),this.ctx.rotate(Math.PI/2)):r===3?(this.ctx.translate(a,o),this.ctx.rotate(Math.PI)):r===4&&(this.ctx.translate(0,o),this.ctx.rotate(-Math.PI/2)),this.ctx.drawImage(i,0,0),this.ctx.restore(),i.close();return}catch{}let s=new Uint8Array(e),c=this.nv12ToRgba(s,t,n),l=new ImageData(new Uint8ClampedArray(c.buffer),t,n);r>=2&&r<=4?(this.tempCanvas||(this.tempCanvas=document.createElement(`canvas`),this.tempCtx=this.tempCanvas.getContext(`2d`)),this.tempCanvas.width=t,this.tempCanvas.height=n,this.tempCtx.putImageData(l,0,0),this.ctx.save(),r===2?(this.ctx.translate(a,0),this.ctx.rotate(Math.PI/2)):r===3?(this.ctx.translate(a,o),this.ctx.rotate(Math.PI)):r===4&&(this.ctx.translate(0,o),this.ctx.rotate(-Math.PI/2)),this.ctx.drawImage(this.tempCanvas,0,0),this.ctx.restore()):this.ctx.putImageData(l,0,0)}async startCamera(e,t=640,n=480,r=15){this.localVideo=e;let i=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:t},height:{ideal:n},frameRate:{ideal:r}},audio:!1});this.localStream=i,e.srcObject=i,e.muted=!0,await e.play(),this.canUseH264Encoder()?this.startH264Capture(i,t,n,r):(this.captureCanvas=document.createElement(`canvas`),this.captureCanvas.width=t,this.captureCanvas.height=n,this.captureCtx=this.captureCanvas.getContext(`2d`,{willReadFrequently:!0}),this.captureInterval=setInterval(()=>this.captureFrameRaw(),Math.floor(1e3/r)))}stopCamera(){if(this.captureInterval&&=(clearInterval(this.captureInterval),null),this.h264Encoder&&this.h264Encoder.state!==`closed`)try{this.h264Encoder.close()}catch{}this.h264Encoder=null,this.localStream&&=(this.localStream.getTracks().forEach(e=>e.stop()),null),this.localVideo&&=(this.localVideo.srcObject=null,null),this.captureCanvas=null,this.captureCtx=null}canUseH264Encoder(){return typeof globalThis.VideoEncoder==`function`&&typeof globalThis.MediaStreamTrackProcessor==`function`}startH264Capture(e,t,n,r){let i=e.getVideoTracks()[0];if(!i)return;let a=t,o=n,s=0,c=new Map;this.h264Encoder=new VideoEncoder({output:(e,t)=>{if(!this.onEncodedCameraFrame)return;let n=new ArrayBuffer(e.byteLength);e.copyTo(n);let r=e.type===`key`,i=t?.decoderConfig?.codedWidth??a,s=t?.decoderConfig?.codedHeight??o,l=0,u=c.get(e.timestamp);u!=null&&(c.delete(e.timestamp),l=Date.now()-u);let d=e.timestamp/1e3;this.onEncodedCameraFrame(n,i,s,d,r,l)},error:e=>{console.error(`[VideoEngine] encoder error:`,e)}}),this.h264Encoder.configure({codec:`avc1.42001f`,width:a,height:o,bitrate:5e5,framerate:r,latencyMode:`realtime`,bitrateMode:`constant`,avc:{format:`annexb`}});let l=new globalThis.MediaStreamTrackProcessor({track:i}).readable.getReader();(async()=>{for(;this.h264Encoder&&this.h264Encoder.state!==`closed`;)try{let{value:e,done:t}=await l.read();if(t||!e)break;if(this.h264Encoder.state!==`configured`){e.close();continue}let n=Date.now(),r=n-this.lastKeyFrameTs,i=this.h264NeedKeyFrame||r>=this.encoderKeyFrameInterval||s===0;c.set(e.timestamp,n),this.h264Encoder.encode(e,{keyFrame:i}),e.close(),s++,i&&(this.lastKeyFrameTs=n,this.h264NeedKeyFrame=!1)}catch{break}})()}captureFrameRaw(){if(!this.captureCtx||!this.captureCanvas||!this.localVideo||!this.onCameraFrame||this.localVideo.readyState<2)return;let e=this.captureCanvas.width,t=this.captureCanvas.height;this.captureCtx.drawImage(this.localVideo,0,0,e,t);let n=this.captureCtx.getImageData(0,0,e,t);this.onCameraFrame(n.data.buffer,e,t)}nv12ToRgba(e,t,n){let r=new Uint8ClampedArray(t*n*4),i=t*n;for(let a=0;a<n;a++)for(let n=0;n<t;n++){let o=a*t+n,s=i+(a>>1)*t+(n&-2),c=e[o],l=e[s]-128,u=e[s+1]-128,d=o*4;r[d]=_(c+1.402*u),r[d+1]=_(c-.344*l-.714*u),r[d+2]=_(c+1.772*l),r[d+3]=255}return r}clearCanvas(){this.canvas&&this.ctx&&this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height)}destroy(){if(this.stopCamera(),this.h264Decoder&&this.h264Decoder.state!==`closed`)try{this.h264Decoder.close()}catch{}this.h264Decoder=null,this.orientationMap.clear(),this.canvas=null,this.ctx=null}};function _(e){return e<0?0:e>255?255:e|0}var v=class{constructor(){this.calls=new Map}addCall(e){this.calls.set(e.callId,{...e})}updateState(e,t){let n=this.calls.get(e);n&&(n.state=t,t===`ended`&&this.calls.delete(e))}updateIsVideo(e,t){let n=this.calls.get(e);n&&(n.isVideo=t)}removeCall(e){this.calls.delete(e)}getCall(e){return this.calls.get(e)}getActiveCall(){for(let e of this.calls.values())if(e.state===`accepted`||e.state===`active`)return e}getRingingCalls(){let e=[];for(let t of this.calls.values())(t.state===`ringing`||t.state===`preaccepted`)&&e.push(t);return e}getAllCalls(){return Array.from(this.calls.values())}hasActiveCalls(){for(let e of this.calls.values())if(e.state!==`ended`)return!0;return!1}clear(){this.calls.clear()}};function y(e){let t=e.mode===`light`,n=e.primaryColor||`#00a884`,r=e.dangerColor||`#f44336`,i=e.backgroundColor||(t?`#f0f2f5`:`#202c33`),a=e.surfaceColor||(t?`#ffffff`:`#111b21`),o=e.textColor||(t?`#111b21`:`#e9edef`),s=e.textSecondaryColor||(t?`#667781`:`#8696a0`),c=e.borderRadius||`16px`,l=e.fontFamily||`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`,u=t?`rgba(0,0,0,0.06)`:`rgba(255,255,255,0.08)`,d=t?`rgba(0,0,0,0.1)`:`rgba(255,255,255,0.1)`,f=t?`rgba(0,0,0,0.14)`:`rgba(255,255,255,0.15)`,p=t?`rgba(0,0,0,0.12)`:`rgba(0,0,0,0.3)`,m=t?`rgba(0,0,0,0.16)`:`rgba(0,0,0,0.4)`,h=t?`rgba(0,0,0,0.08)`:`rgba(255,255,255,0.06)`,g=t?`rgba(0,0,0,0.12)`:`rgba(255,255,255,0.1)`;return`
    :host {
      all: initial;
      font-family: ${l};
      color: ${o};
      --primary: ${n};
      --danger: ${r};
      --bg: ${i};
      --surface: ${a};
      --text: ${o};
      --text-sec: ${s};
      --radius: ${c};
    }

    * { margin: 0; padding: 0; box-sizing: border-box; }

    .zapi-call-root {
      position: fixed;
      z-index: 2147483647;
      font-family: ${l};
    }
    .zapi-call-root.bottom-right { bottom: 20px; right: 20px; }
    .zapi-call-root.bottom-left { bottom: 20px; left: 20px; }
    .zapi-call-root.top-right { top: 20px; right: 20px; }
    .zapi-call-root.top-left { top: 20px; left: 20px; }

    /* Bubble */
    .bubble {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--primary);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 4px 12px ${p};
      transition: transform 0.2s, box-shadow 0.2s;
      position: relative;
      user-select: none;
    }
    .bubble:hover { transform: scale(1.08); box-shadow: 0 6px 20px ${m}; }
    .bubble:active { transform: scale(0.95); }
    .bubble svg { width: 26px; height: 26px; color: #fff; }

    .bubble .badge {
      position: absolute;
      top: -2px;
      right: -2px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: var(--danger);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      display: none;
    }
    .bubble .badge.visible { display: flex; }

    .bubble .conn-dot {
      position: absolute;
      bottom: 2px;
      right: 2px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #f44336;
      border: 2px solid var(--primary);
    }
    .bubble .conn-dot.connected { background: #4caf50; }

    .bubble.ringing {
      animation: bubble-pulse 1.5s ease-in-out infinite;
    }
    @keyframes bubble-pulse {
      0%, 100% { box-shadow: 0 4px 12px ${p}; }
      50% { box-shadow: 0 4px 12px ${p}, 0 0 0 12px rgba(0,168,132,0.2); }
    }

    /* Panel */
    .panel {
      position: absolute;
      bottom: 66px;
      right: 0;
      width: 360px;
      max-height: 560px;
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: 0 8px 32px ${m};
      overflow: hidden;
      transform: translateY(10px);
      opacity: 0;
      pointer-events: none;
      transition: transform 0.25s ease, opacity 0.25s ease;
      display: flex;
      flex-direction: column;
    }
    .panel.open {
      transform: translateY(0);
      opacity: 1;
      pointer-events: auto;
    }
    .zapi-call-root.bottom-left .panel { right: auto; left: 0; }
    .zapi-call-root.top-right .panel { bottom: auto; top: 66px; }
    .zapi-call-root.top-left .panel { bottom: auto; top: 66px; right: auto; left: 0; }

    /* Panel header with tabs */
    .panel-header {
      background: var(--bg);
      border-bottom: 1px solid ${h};
      flex-shrink: 0;
    }
    .panel-header-top {
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .panel-header-top h3 {
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
    }
    .panel-header .close-btn {
      width: 28px;
      height: 28px;
      border: none;
      background: transparent;
      color: var(--text-sec);
      cursor: pointer;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s;
    }
    .panel-header .close-btn:hover { background: ${u}; }
    .panel-header .close-btn svg { width: 18px; height: 18px; }

    /* Tabs */
    .tabs {
      display: flex;
      padding: 0 8px;
    }
    .tab {
      flex: 1;
      padding: 10px 8px;
      border: none;
      background: transparent;
      color: var(--text-sec);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: color 0.2s;
      font-family: inherit;
    }
    .tab svg { width: 16px; height: 16px; }
    .tab:hover { color: var(--text); }
    .tab.active { color: var(--primary); }
    .tab.active::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 16px;
      right: 16px;
      height: 2px;
      background: var(--primary);
      border-radius: 2px 2px 0 0;
    }

    /* Panel body / views */
    .panel-body {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      min-height: 0;
    }
    .view {
      display: none;
      animation: view-in 0.2s ease;
    }
    .view.active { display: block; }
    @keyframes view-in {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* ── Dialer view ── */
    .dialer {
      padding: 8px 16px 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .dialer-display {
      width: 100%;
      height: 56px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      margin-bottom: 8px;
    }
    .dialer-input {
      width: 100%;
      background: transparent;
      border: none;
      padding: 0 40px;
      color: var(--text);
      font-size: 28px;
      font-weight: 300;
      font-family: inherit;
      text-align: center;
      letter-spacing: 1.5px;
      outline: none;
      font-variant-numeric: tabular-nums;
      caret-color: var(--primary);
    }
    .dialer-input::placeholder { color: var(--text-sec); font-size: 16px; font-weight: 400; letter-spacing: 0; }
    .dialer-input.error::placeholder { color: #e74c3c; }
    .backspace-btn {
      position: absolute;
      right: 0;
      width: 36px;
      height: 36px;
      border: none;
      background: transparent;
      color: var(--text-sec);
      cursor: pointer;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s, color 0.2s;
    }
    .backspace-btn:hover { background: ${u}; color: var(--text); }
    .backspace-btn svg { width: 20px; height: 20px; }

    /* Numpad */
    .numpad {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      width: 100%;
      max-width: 240px;
      margin-bottom: 12px;
    }
    .numpad-key {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      border: none;
      background: var(--bg);
      color: var(--text);
      font-size: 22px;
      font-weight: 400;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      transition: background 0.15s, transform 0.1s;
      user-select: none;
      font-family: inherit;
      justify-self: center;
      line-height: 1;
    }
    .numpad-key:hover { background: ${d}; }
    .numpad-key:active { transform: scale(0.92); background: ${f}; }
    .numpad-key .sub {
      font-size: 8px;
      color: var(--text-sec);
      letter-spacing: 1.5px;
      margin-top: 1px;
      font-weight: 600;
    }

    /* Call buttons */
    .call-btns {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .call-btn {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: none;
      background: var(--primary);
      color: #fff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(0,168,132,0.3);
      transition: transform 0.15s, box-shadow 0.15s;
    }
    .call-btn:hover { transform: scale(1.08); box-shadow: 0 6px 24px rgba(0,168,132,0.4); }
    .call-btn:active { transform: scale(0.95); }
    .call-btn svg { width: 26px; height: 26px; }
    .call-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
      box-shadow: 0 4px 16px rgba(0,168,132,0.15);
    }
    .video-call-btn {
      background: #2196f3;
      box-shadow: 0 4px 16px rgba(33,150,243,0.3);
    }
    .video-call-btn:hover { box-shadow: 0 6px 24px rgba(33,150,243,0.4); }

    /* ── Calls view ── */
    .calls-view {
      padding: 8px;
    }

    .empty-state {
      padding: 40px 16px;
      text-align: center;
      color: var(--text-sec);
      font-size: 13px;
    }
    .empty-state .icon {
      font-size: 36px;
      margin-bottom: 8px;
    }

    /* Call Card */
    .call-card {
      background: var(--bg);
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 8px;
      animation: card-in 0.3s ease;
    }
    .call-card.ended {
      opacity: 0.5;
      animation: card-out 0.5s ease forwards;
    }
    @keyframes card-in {
      from { transform: translateY(-8px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    @keyframes card-out {
      to { transform: translateY(8px); opacity: 0; }
    }

    .call-card-top {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
    }

    .avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--surface);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .avatar svg { width: 22px; height: 22px; color: var(--text-sec); }
    .avatar .avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }

    .call-info { flex: 1; min-width: 0; }
    .call-phone {
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .call-meta {
      font-size: 12px;
      color: var(--text-sec);
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 2px;
    }
    .call-meta svg { width: 13px; height: 13px; }

    .state-badge {
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      flex-shrink: 0;
    }
    .state-badge.ringing {
      background: #f9a825;
      color: #000;
      animation: badge-pulse 1.5s ease-in-out infinite;
    }
    .state-badge.preaccepted { background: #ff9800; color: #000; }
    .state-badge.accepted { background: #2196f3; color: #fff; }
    .state-badge.active { background: var(--primary); color: #fff; }
    .state-badge.ended { background: var(--danger); color: #fff; }
    @keyframes badge-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }

    .timer {
      font-size: 22px;
      font-weight: 300;
      text-align: center;
      margin: 8px 0;
      font-variant-numeric: tabular-nums;
      color: var(--text);
    }

    .call-actions {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }

    .btn {
      flex: 1;
      padding: 10px 16px;
      border: none;
      border-radius: 24px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s, opacity 0.15s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-family: inherit;
    }
    .btn:hover { transform: scale(1.03); }
    .btn:active { transform: scale(0.97); }
    .btn svg { width: 18px; height: 18px; }
    .btn-accept { background: var(--primary); color: #fff; }
    .btn-reject { background: var(--danger); color: #fff; }
    .btn-mute {
      width: 44px;
      height: 44px;
      flex: none;
      border-radius: 50%;
      background: var(--bg);
      border: 1px solid ${g};
      color: var(--text);
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.2s;
    }
    .btn-mute:hover { background: ${u}; }
    .btn-mute.muted { background: var(--danger); color: #fff; border-color: transparent; }
    .btn-mute svg { width: 20px; height: 20px; }

    /* ── In-Call view ── */
    .incall-view {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }
    .incall-view .audio-call-ui {
      padding: 24px 16px;
    }
    .incall-avatar {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;
    }
    .incall-avatar svg { width: 40px; height: 40px; color: var(--text-sec); }
    .incall-avatar .avatar-img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
    .incall-phone {
      font-size: 20px;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 4px;
    }
    .incall-state {
      font-size: 14px;
      color: var(--text-sec);
      margin-bottom: 4px;
    }
    .incall-timer {
      font-size: 28px;
      font-weight: 300;
      color: var(--text);
      font-variant-numeric: tabular-nums;
      margin-bottom: 20px;
    }

    /* Audio level bar */
    .audio-level-wrap {
      width: 100%;
      max-width: 200px;
      height: 6px;
      background: var(--bg);
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 28px;
    }
    .audio-level-bar {
      height: 100%;
      width: 0%;
      background: var(--primary);
      border-radius: 3px;
      transition: width 0.1s ease;
    }

    /* In-call controls */
    .incall-controls {
      display: flex;
      align-items: center;
      gap: 32px;
    }
    .incall-btn {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.15s;
    }
    .incall-btn:hover { transform: scale(1.08); }
    .incall-btn:active { transform: scale(0.95); }
    .incall-btn svg { width: 24px; height: 24px; }
    .incall-btn-mute {
      background: var(--bg);
      color: var(--text);
      border: 1px solid ${g};
    }
    .incall-btn-mute.muted {
      background: var(--danger);
      color: #fff;
      border-color: transparent;
    }
    .incall-btn-camera {
      background: var(--bg);
      color: var(--text);
      border: 1px solid ${g};
    }
    .incall-btn-camera:hover { background: ${u}; }
    .incall-btn-camera.muted {
      color: var(--text-sec);
    }
    .incall-btn-end {
      background: var(--danger);
      color: #fff;
      width: 64px;
      height: 64px;
    }
    .incall-btn-end svg { width: 28px; height: 28px; }

    /* ── Video Call ── */
    .audio-call-ui {
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .video-container {
      position: relative;
      width: 100%;
      height: 420px;
      overflow: hidden;
      background: #000;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 0 0 12px 12px;
    }
    .remote-video {
      max-width: 100%;
      max-height: 100%;
      display: block;
      object-fit: contain;
    }
    .remote-placeholder {
      position: absolute;
      inset: 0;
      align-items: center;
      justify-content: center;
      background: #000;
      z-index: 1;
    }
    .remote-placeholder-avatar {
      width: 96px;
      height: 96px;
      border-radius: 50%;
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .remote-placeholder-avatar svg { width: 48px; height: 48px; color: var(--text-sec); }
    .remote-placeholder-avatar .avatar-img { width: 100%; height: 100%; object-fit: cover; }
    .video-overlay-top {
      position: absolute;
      top: 0; left: 0; right: 0;
      padding: 16px;
      background: linear-gradient(to bottom, rgba(0,0,0,0.6), transparent);
      z-index: 2;
    }
    .video-caller-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .video-phone {
      font-size: 15px;
      font-weight: 600;
      color: #fff;
      text-shadow: 0 1px 3px rgba(0,0,0,0.5);
    }
    .video-timer {
      font-size: 14px;
      font-weight: 500;
      color: rgba(255,255,255,0.85);
      font-variant-numeric: tabular-nums;
      text-shadow: 0 1px 3px rgba(0,0,0,0.5);
    }
    .video-overlay-bottom {
      position: absolute;
      bottom: 0; left: 0; right: 0;
      padding: 20px;
      background: linear-gradient(to top, rgba(0,0,0,0.6), transparent);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 32px;
      z-index: 2;
    }
    .video-overlay-bottom .incall-btn {
      backdrop-filter: blur(8px);
    }
    .video-btn-mute {
      background: rgba(255,255,255,0.2) !important;
      color: #fff !important;
      border: none !important;
    }
    .video-btn-mute.muted {
      background: var(--danger) !important;
    }
    .video-btn-camera {
      background: rgba(255,255,255,0.2) !important;
      color: #fff !important;
      border: none !important;
    }
    .video-btn-camera.muted {
      background: rgba(255,255,255,0.1) !important;
      color: rgba(255,255,255,0.5) !important;
    }
    .video-btn-end {
      background: var(--danger) !important;
      color: #fff !important;
    }
    .video-btn-end svg { width: 28px; height: 28px; }

    /* ── Contacts view ── */
    .contacts-wrapper {
      display: flex;
      flex-direction: column;
      height: 400px;
    }
    .contacts-search-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      border-bottom: 1px solid ${h};
      flex-shrink: 0;
    }
    .contacts-search-input-wrap {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--bg);
      border-radius: 20px;
      padding: 0 12px;
      height: 36px;
    }
    .contacts-search-input-wrap svg {
      width: 16px;
      height: 16px;
      color: var(--text-sec);
      flex-shrink: 0;
    }
    .contacts-search-input {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--text);
      font-size: 13px;
      font-family: inherit;
      outline: none;
    }
    .contacts-search-input::placeholder { color: var(--text-sec); }
    .contacts-refresh-btn {
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      color: var(--text-sec);
      cursor: pointer;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s, color 0.2s;
      flex-shrink: 0;
    }
    .contacts-refresh-btn:hover { background: ${u}; color: var(--text); }
    .contacts-refresh-btn svg { width: 18px; height: 18px; }

    .contacts-list {
      flex: 1;
      overflow-y: auto;
      padding: 4px 8px;
    }
    .contacts-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 16px;
      color: var(--text-sec);
      font-size: 13px;
      gap: 12px;
    }
    .spinner {
      width: 24px;
      height: 24px;
      border: 3px solid ${u};
      border-top-color: var(--primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .contact-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 8px;
      border-radius: 10px;
      cursor: default;
      transition: background 0.15s;
    }
    .contact-item:hover { background: ${u}; }
    .contact-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--bg);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      overflow: hidden;
      font-size: 14px;
      font-weight: 600;
      color: var(--text-sec);
    }
    .contact-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .contact-info {
      flex: 1;
      min-width: 0;
    }
    .contact-name {
      font-size: 14px;
      font-weight: 500;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .contact-phone {
      font-size: 12px;
      color: var(--text-sec);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .contact-call-btn {
      width: 32px;
      height: 32px;
      border: none;
      background: var(--primary);
      color: #fff;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: transform 0.15s;
    }
    .contact-call-btn:hover { transform: scale(1.1); }
    .contact-call-btn:active { transform: scale(0.95); }
    .contact-call-btn svg { width: 16px; height: 16px; }

    /* Hide header tabs during video call */
    .incall-view .video-container[style*="flex"] ~ .panel-header { display: none; }

    /* ── Minimal / draggable mode ── */
    .zapi-call-root.minimal {
      position: static;
    }
    .zapi-call-root.minimal .panel {
      position: fixed;
      bottom: auto;
      right: auto;
      cursor: grab;
      user-select: none;
    }
    .zapi-call-root.minimal .panel.dragging {
      cursor: grabbing;
    }
    .zapi-call-root.minimal .panel .incall-btn,
    .zapi-call-root.minimal .panel input,
    .zapi-call-root.minimal .panel button {
      cursor: pointer;
    }
  `}var b=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.57.57a1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z"/></svg>`,x=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 010-1.36C3.34 8.75 7.46 7 12 7s8.66 1.75 11.71 4.72c.18.18.29.44.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 00-2.67-1.85.99.99 0 01-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>`,S=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 00-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>`,C=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm-1-9c0-.55.45-1 1-1s1 .45 1 1v6c0 .55-.45 1-1 1s-1-.45-1-1V5z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>`,w=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/></svg>`,T=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`,E=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>`,D=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z"/></svg>`,O=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/></svg>`,k=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-3 12.59L17.59 17 14 13.41 10.41 17 9 15.59 12.59 12 9 8.41 10.41 7 14 10.59 17.59 7 19 8.41 15.41 12 19 15.59z"/></svg>`,A=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 19c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM6 1c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12-8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-6 8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg>`,j=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 15.5c-1.25 0-2.45-.2-3.57-.57a1.02 1.02 0 00-1.02.24l-2.2 2.2a15.045 15.045 0 01-6.59-6.59l2.2-2.21a.96.96 0 00.25-1A11.36 11.36 0 018.5 4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1 0 9.39 7.61 17 17 17 .55 0 1-.45 1-1v-3.5c0-.55-.45-1-1-1zM19 12h2c0-4.97-4.03-9-9-9v2c3.87 0 7 3.13 7 7zm-4 0h2c0-2.76-2.24-5-5-5v2c1.66 0 3 1.34 3 3z"/></svg>`,M=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,N=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 001.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 00-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.5 6.5 0 005.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`,P=`<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`;function F(e){let t=Math.floor(e/1e3),n=Math.floor(t/60),r=t%60;return`${String(n).padStart(2,`0`)}:${String(r).padStart(2,`0`)}`}function I(e){if(!e||e===`unknown`)return e;let t=e.replace(/\D/g,``);return t.length<=4?e:t.length===13&&t.startsWith(`55`)?`+${t.slice(0,2)} (${t.slice(2,4)}) ${t.slice(4,9)}-${t.slice(9)}`:t.length===12&&t.startsWith(`55`)?`+${t.slice(0,2)} (${t.slice(2,4)}) ${t.slice(4,8)}-${t.slice(8)}`:`+${t}`}var L=[{digit:`1`,sub:``},{digit:`2`,sub:`ABC`},{digit:`3`,sub:`DEF`},{digit:`4`,sub:`GHI`},{digit:`5`,sub:`JKL`},{digit:`6`,sub:`MNO`},{digit:`7`,sub:`PQRS`},{digit:`8`,sub:`TUV`},{digit:`9`,sub:`WXYZ`},{digit:`*`,sub:``},{digit:`0`,sub:`+`},{digit:`#`,sub:``}],R=class{constructor(e){this.open=!1,this.dragState=null,this.muted=!1,this.timers=new Map,this.timerStarts=new Map,this.currentView=`dialer`,this.contactsLoaded=!1,this.contactsCache=[],this.pictureCache=new Map,this.pictureRequested=new Set,this.activeCallId=null,this.cameraOn=!1,this.incallTimer=null,this.config=e,this.host=document.createElement(`div`),this.host.id=`zapi-call-widget`,this.shadow=this.host.attachShadow({mode:`closed`});let t=document.createElement(`style`);t.textContent=y(e.theme),this.shadow.appendChild(t),this.buildDOM(),document.body.appendChild(this.host)}buildDOM(){let e=this.config.minimal===!0;if(this.root=document.createElement(`div`),this.root.className=`zapi-call-root ${this.config.position}`,this.panel=document.createElement(`div`),this.panel.className=`panel`,!e){let e=document.createElement(`div`);e.className=`panel-header`,e.innerHTML=`
        <div class="panel-header-top">
          <h3>Telefone</h3>
          <button class="close-btn">${O}</button>
        </div>
        <div class="tabs">
          <button class="tab active" data-tab="dialer">${A} Discador</button>
          <button class="tab" data-tab="calls">${j} Chamadas</button>
          <button class="tab" data-tab="contacts">${M} Contatos</button>
        </div>
      `,e.querySelector(`.close-btn`).addEventListener(`click`,()=>this.togglePanel(!1)),this.tabDialer=e.querySelector(`[data-tab="dialer"]`),this.tabCalls=e.querySelector(`[data-tab="calls"]`),this.tabContacts=e.querySelector(`[data-tab="contacts"]`),this.tabDialer.addEventListener(`click`,()=>this.switchView(`dialer`)),this.tabCalls.addEventListener(`click`,()=>this.switchView(`calls`)),this.tabContacts.addEventListener(`click`,()=>this.switchView(`contacts`)),this.panel.appendChild(e)}let t=document.createElement(`div`);t.className=`panel-body`,e||(this.dialerView=document.createElement(`div`),this.dialerView.className=`view active`,this.buildDialerView(),t.appendChild(this.dialerView),this.callsView=document.createElement(`div`),this.callsView.className=`view`,this.callsView.innerHTML=`
        <div class="calls-view">
          <div class="empty-state">
            <div class="icon">&#128222;</div>
            <p>Nenhuma chamada ativa</p>
          </div>
        </div>
      `,t.appendChild(this.callsView),this.contactsView=document.createElement(`div`),this.contactsView.className=`view`,this.buildContactsView(),t.appendChild(this.contactsView)),this.incallView=document.createElement(`div`),this.incallView.className=e?`view active`:`view`,this.buildInCallView(),t.appendChild(this.incallView),this.panel.appendChild(t),this.root.appendChild(this.panel),e||(this.bubble=document.createElement(`div`),this.bubble.className=`bubble`,this.bubble.innerHTML=`
        ${b}
        <span class="badge">0</span>
        <span class="conn-dot"></span>
      `,this.badge=this.bubble.querySelector(`.badge`),this.connDot=this.bubble.querySelector(`.conn-dot`),this.bubble.addEventListener(`click`,()=>{this.togglePanel(),this.config.onResume()}),this.root.appendChild(this.bubble)),e&&(this.open=!0,this.panel.classList.add(`open`),this.currentView=`incall`,this.root.classList.add(`minimal`),this.setupMinimalPosition(),this.setupDrag()),this.shadow.appendChild(this.root)}setupMinimalPosition(){let e=this.config.position||`bottom-right`;e.includes(`bottom`)?this.panel.style.bottom=`20px`:this.panel.style.top=`20px`,e.includes(`right`)?this.panel.style.right=`20px`:this.panel.style.left=`20px`}setupDrag(){this.panel.addEventListener(`mousedown`,e=>{if(e.target.closest(`button, input, canvas`))return;let t=this.panel.getBoundingClientRect();this.dragState={startX:e.clientX,startY:e.clientY,panelX:t.left,panelY:t.top},this.panel.classList.add(`dragging`),e.preventDefault()}),document.addEventListener(`mousemove`,e=>{if(!this.dragState)return;let t=e.clientX-this.dragState.startX,n=e.clientY-this.dragState.startY,r=this.dragState.panelX+t,i=this.dragState.panelY+n;this.panel.style.right=`auto`,this.panel.style.bottom=`auto`,this.panel.style.left=`${r}px`,this.panel.style.top=`${i}px`}),document.addEventListener(`mouseup`,()=>{this.dragState&&(this.dragState=null,this.panel.classList.remove(`dragging`))})}buildDialerView(){let e=document.createElement(`div`);e.className=`dialer`;let t=document.createElement(`div`);t.className=`dialer-display`,this.dialerInput=document.createElement(`input`),this.dialerInput.className=`dialer-input`,this.dialerInput.type=`tel`,this.dialerInput.placeholder=`Digite o numero`,this.dialerInput.addEventListener(`keydown`,e=>{e.key===`Enter`&&this.handleMakeCall()});let n=document.createElement(`button`);n.className=`backspace-btn`,n.innerHTML=k,n.addEventListener(`click`,()=>{this.dialerInput.value=this.dialerInput.value.slice(0,-1),this.dialerInput.focus()}),t.appendChild(this.dialerInput),t.appendChild(n),e.appendChild(t);let r=document.createElement(`div`);r.className=`numpad`;for(let e of L){let t=document.createElement(`button`);t.className=`numpad-key`,t.innerHTML=`<span>${e.digit}</span>${e.sub?`<span class="sub">${e.sub}</span>`:``}`,t.addEventListener(`click`,()=>{this.dialerInput.value+=e.digit,this.dialerInput.focus()}),r.appendChild(t)}e.appendChild(r);let i=document.createElement(`div`);i.className=`call-btns`;let a=document.createElement(`button`);if(a.className=`call-btn`,a.innerHTML=b,a.addEventListener(`click`,()=>this.handleMakeCall(!1)),i.appendChild(a),this.config.showVideoDialButton){let e=document.createElement(`button`);e.className=`call-btn video-call-btn`,e.innerHTML=E,e.addEventListener(`click`,()=>this.handleMakeCall(!0)),i.appendChild(e)}e.appendChild(i),this.dialerView.appendChild(e)}buildContactsView(){let e=document.createElement(`div`);e.className=`contacts-wrapper`;let t=document.createElement(`div`);t.className=`contacts-search-row`,t.innerHTML=`
      <div class="contacts-search-input-wrap">
        ${N}
        <input class="contacts-search-input" type="text" placeholder="Buscar contato..." />
      </div>
      <button class="contacts-refresh-btn">${P}</button>
    `;let n=t.querySelector(`.contacts-search-input`);n.addEventListener(`input`,()=>this.filterContacts(n.value)),t.querySelector(`.contacts-refresh-btn`).addEventListener(`click`,()=>{this.contactsLoaded=!1,this.loadContacts()}),e.appendChild(t);let r=document.createElement(`div`);r.className=`contacts-list`,r.innerHTML=`<div class="empty-state"><p>Clique na aba para carregar</p></div>`,e.appendChild(r),this.contactsView.appendChild(e)}loadContacts(){let e=this.contactsView.querySelector(`.contacts-list`);e.innerHTML=`<div class="contacts-loading"><div class="spinner"></div><p>Carregando contatos...</p></div>`,this.config.onRequestContacts()}filterContacts(e){let t=e.toLowerCase().trim(),n=this.contactsView.querySelector(`.contacts-list`),r=t?this.contactsCache.filter(e=>e.name.toLowerCase().includes(t)||e.phone.includes(t)):this.contactsCache;this.renderContactsList(n,r)}renderContactsList(e,t){if(t.length===0){e.innerHTML=`<div class="empty-state"><p>Nenhum contato encontrado</p></div>`;return}e.innerHTML=``;for(let n of t){let t=document.createElement(`div`);t.className=`contact-item`;let r=(n.short||n.name||`?`).charAt(0).toUpperCase();t.innerHTML=`
        <div class="contact-avatar">${n.imgUrl?`<img src="${n.imgUrl}" />`:`<span>${r}</span>`}</div>
        <div class="contact-info">
          <div class="contact-name">${n.name||n.phone}</div>
          <div class="contact-phone">${n.phone}</div>
        </div>
        <button class="contact-call-btn">${b}</button>
      `,t.querySelector(`.contact-call-btn`).addEventListener(`click`,()=>{let e=n.phone.replace(/[^0-9+]/g,``);this.config.onMakeCall(e,!1)}),e.appendChild(t)}}updateContacts(e){this.contactsCache=e,this.contactsLoaded=!0;let t=this.contactsView.querySelector(`.contacts-list`);t&&this.renderContactsList(t,e)}buildInCallView(){let e=document.createElement(`div`);e.className=`incall-view`,e.innerHTML=`
      <div class="video-container" style="display:none;">
        <canvas class="remote-video"></canvas>
        <div class="remote-placeholder" style="display:none;">
          <div class="remote-placeholder-avatar">${T}</div>
        </div>
        <div class="video-overlay-top">
          <div class="video-caller-info">
            <div class="video-phone"></div>
            <div class="video-timer">00:00</div>
          </div>
        </div>
        <div class="video-overlay-bottom">
          <button class="incall-btn video-btn-mute">${C}</button>
          <button class="incall-btn video-btn-camera">${D}</button>
          <button class="incall-btn video-btn-end">${x}</button>
        </div>
      </div>
      <div class="audio-call-ui">
        <div class="incall-avatar">${T}</div>
        <div class="incall-phone"></div>
        <div class="incall-state"></div>
        <div class="incall-timer">00:00</div>
        <div class="audio-level-wrap">
          <div class="audio-level-bar"></div>
        </div>
        <div class="incall-controls">
          <button class="incall-btn incall-btn-mute">${C}</button>
          <button class="incall-btn incall-btn-camera">${D}</button>
          <button class="incall-btn incall-btn-end">${x}</button>
        </div>
      </div>
    `,this.videoContainer=e.querySelector(`.video-container`),this.remoteVideoCanvas=e.querySelector(`.remote-video`),this.remotePlaceholder=e.querySelector(`.remote-placeholder`),this.incallPhoneEl=e.querySelector(`.incall-phone`),this.incallStateEl=e.querySelector(`.incall-state`),this.incallTimerEl=e.querySelector(`.incall-timer`),this.audioLevelBar=e.querySelector(`.audio-level-bar`),this.videoPhoneEl=e.querySelector(`.video-phone`),this.videoTimerEl=e.querySelector(`.video-timer`),this.incallMuteBtn=e.querySelector(`.incall-btn-mute`),this.incallMuteBtn.addEventListener(`click`,()=>{this.muted=!this.muted,this.config.onMute(this.muted,this.activeCallId||void 0),this.updateMuteButtons()}),e.querySelector(`.video-btn-mute`).addEventListener(`click`,()=>{this.muted=!this.muted,this.config.onMute(this.muted,this.activeCallId||void 0),this.updateMuteButtons()}),e.querySelectorAll(`.video-btn-camera, .incall-btn-camera`).forEach(e=>{e.addEventListener(`click`,()=>{this.config.onCamera(this.activeCallId||void 0)})}),e.querySelector(`.incall-btn-end`).addEventListener(`click`,()=>{this.activeCallId&&this.config.onReject(this.activeCallId)}),e.querySelector(`.video-btn-end`).addEventListener(`click`,()=>{this.activeCallId&&this.config.onReject(this.activeCallId)}),this.incallView.appendChild(e)}handleMakeCall(e=!1){let t=this.dialerInput.value.replace(/\s/g,``);t&&(this.config.onMakeCall(t,e),console.log(`[ZAPICall] makeCall from widget:`,t,e?`(video)`:`(audio)`))}switchView(e){this.currentView=e,this.dialerView.classList.toggle(`active`,e===`dialer`),this.callsView.classList.toggle(`active`,e===`calls`),this.contactsView.classList.toggle(`active`,e===`contacts`),this.incallView.classList.toggle(`active`,e===`incall`),this.tabDialer.classList.toggle(`active`,e===`dialer`),this.tabCalls.classList.toggle(`active`,e===`calls`),this.tabContacts.classList.toggle(`active`,e===`contacts`),e===`contacts`&&!this.contactsLoaded&&this.loadContacts()}togglePanel(e){this.open=e===void 0?!this.open:e,this.panel.classList.toggle(`open`,this.open)}openPanel(){this.togglePanel(!0)}closePanel(){this.togglePanel(!1)}isPanelOpen(){return this.open}updateCalls(e,t){let n=this.config.minimal===!0;n||this.connDot.classList.toggle(`connected`,t);let r=e.filter(e=>e.state!==`ended`),i=e.filter(e=>e.state===`ringing`||e.state===`preaccepted`||e.state===`calling`),a=e.find(e=>e.state===`active`)||e.find(e=>e.state===`accepted`)||e.find(e=>e.state===`calling`);if(n||(r.length>0?(this.badge.textContent=String(r.length),this.badge.classList.add(`visible`)):this.badge.classList.remove(`visible`),this.bubble.classList.toggle(`ringing`,i.length>0),i.length>0&&!this.open&&this.togglePanel(!0)),a){this.activeCallId=a.callId,this.incallPhoneEl.textContent=a.notify||I(a.from),this.incallStateEl.textContent=this.stateLabel(a.state),this.videoPhoneEl&&(this.videoPhoneEl.textContent=a.notify||I(a.from));let e=this.incallView.querySelector(`.incall-avatar`);e&&e.dataset.avatarPhone!==a.from&&(e.dataset.avatarPhone=a.from,e.innerHTML=this.renderAvatar(a.from)),a.state===`accepted`||a.state===`active`?(this.timerStarts.has(a.callId)||this.timerStarts.set(a.callId,Date.now()),this.startInCallTimer(a.callId)):this.stopInCallTimer(),!n&&this.currentView!==`incall`&&this.switchView(`incall`)}else!n&&this.currentView===`incall`&&(this.activeCallId=null,this.stopInCallTimer(),i.length>0?this.switchView(`calls`):this.switchView(`dialer`));n||(i.length>0&&!a&&this.currentView===`dialer`&&this.switchView(`calls`),this.renderCallsList(e))}renderCallsList(e){let t=this.callsView.querySelector(`.calls-view`);if(e.length===0){t.innerHTML=`
        <div class="empty-state">
          <div class="icon">&#128222;</div>
          <p>Nenhuma chamada ativa</p>
        </div>
      `,this.clearAllTimers();return}t.innerHTML=``;for(let n of e)t.appendChild(this.buildCallCard(n))}buildCallCard(e){let t=document.createElement(`div`);t.className=`call-card${e.state===`ended`?` ended`:``}`,t.dataset.callId=e.callId;let n=e.state===`ringing`||e.state===`preaccepted`,r=e.state===`calling`,i=e.state===`accepted`||e.state===`active`;return t.innerHTML=`
      <div class="call-card-top">
        <div class="avatar" data-avatar-phone="${e.from}">${this.renderAvatar(e.from)}</div>
        <div class="call-info">
          ${e.notify?`<div class="call-name">${e.notify}</div>`:``}
          <div class="call-phone">${I(e.from)}</div>
          <div class="call-meta">
            ${e.isVideo?E:b}
            <span>${e.isVideo?`Video`:`Audio`}${e.isGroup?` (Grupo)`:``}</span>
          </div>
        </div>
        <span class="state-badge ${e.state}">${this.stateLabel(e.state)}</span>
      </div>
      ${i?`<div class="timer" data-timer="${e.callId}">00:00</div>`:``}
      ${n?`
        <div class="call-actions">
          <button class="btn btn-accept" data-accept="${e.callId}">
            ${S} Aceitar
          </button>
          <button class="btn btn-reject" data-reject="${e.callId}">
            ${x} Rejeitar
          </button>
        </div>
      `:``}
      ${r||i?`
        <div class="call-actions">
          <button class="btn btn-reject" data-reject="${e.callId}" style="flex:1">
            ${x} Encerrar
          </button>
        </div>
      `:``}
    `,t.querySelector(`[data-accept="${e.callId}"]`)?.addEventListener(`click`,()=>{this.config.onAccept(e.callId),this.config.onResume()}),t.querySelectorAll(`[data-reject="${e.callId}"]`).forEach(t=>t.addEventListener(`click`,()=>this.config.onReject(e.callId))),i&&(this.timerStarts.has(e.callId)||this.timerStarts.set(e.callId,Date.now()),this.startTimer(e.callId,t)),e.state===`ended`&&this.stopTimer(e.callId),t}stateLabel(e){switch(e){case`ringing`:return`Chamando`;case`calling`:return`Ligando...`;case`preaccepted`:return`Conectando`;case`accepted`:return`Aceita`;case`active`:return`Ativa`;case`ended`:return`Encerrada`;default:return e}}startTimer(e,t){this.stopTimer(e);let n=this.timerStarts.get(e)||Date.now(),r=t.querySelector(`[data-timer="${e}"]`);if(!r)return;let i=()=>{r.textContent=F(Date.now()-n)};i(),this.timers.set(e,setInterval(i,1e3))}stopTimer(e){let t=this.timers.get(e);t&&(clearInterval(t),this.timers.delete(e))}startInCallTimer(e){this.stopInCallTimer();let t=this.timerStarts.get(e)||Date.now(),n=()=>{let e=F(Date.now()-t);this.incallTimerEl.textContent=e,this.videoTimerEl&&(this.videoTimerEl.textContent=e)};n(),this.incallTimer=setInterval(n,1e3)}stopInCallTimer(){this.incallTimer&&=(clearInterval(this.incallTimer),null),this.incallTimerEl.textContent=`00:00`}showVideo(e){if(!this.videoContainer)return;this.videoContainer.style.display=e?`flex`:`none`;let t=this.incallView.querySelector(`.audio-call-ui`);t&&(t.style.display=e?`none`:``),e&&(this.videoPhoneEl.textContent=this.incallPhoneEl.textContent,this.videoTimerEl.textContent=this.incallTimerEl.textContent)}getRemoteCanvas(){return this.remoteVideoCanvas}resetCamera(){this.setCameraState(!1)}setCameraState(e){this.cameraOn=e,this.updateCameraButton()}showRemotePlaceholder(e){if(e){let e=this.incallView.querySelector(`.incall-avatar`),t=this.remotePlaceholder.querySelector(`.remote-placeholder-avatar`);e&&(t.innerHTML=e.innerHTML,e.dataset.avatarPhone&&(t.dataset.avatarPhone=e.dataset.avatarPhone))}this.remotePlaceholder.style.display=e?`flex`:`none`}updateMuteButtons(){this.incallMuteBtn.classList.toggle(`muted`,this.muted),this.incallMuteBtn.innerHTML=this.muted?w:C;let e=this.incallView.querySelector(`.video-btn-mute`);e&&(e.classList.toggle(`muted`,this.muted),e.innerHTML=this.muted?w:C)}updateCameraButton(){this.incallView.querySelectorAll(`.video-btn-camera, .incall-btn-camera`).forEach(e=>{e.classList.toggle(`muted`,!this.cameraOn),e.innerHTML=this.cameraOn?E:D})}showMakeCallError(e){if(!this.dialerInput)return;let t=e.includes(`PHONE_NOT_ON_WHATSAPP`)?`Número não encontrado`:`Erro ao realizar chamada`,n=this.dialerInput.placeholder;this.dialerInput.value=``,this.dialerInput.placeholder=t,this.dialerInput.classList.add(`error`),setTimeout(()=>{this.dialerInput.placeholder=n,this.dialerInput.classList.remove(`error`)},3e3)}updateAudioLevel(e){let t=Math.min(100,Math.max(0,e*100));this.audioLevelBar.style.width=`${t}%`}renderAvatar(e){let t=this.pictureCache.get(e);return t?`<img src="${t}" class="avatar-img" />`:(!this.pictureRequested.has(e)&&e&&(this.pictureRequested.add(e),this.config.onRequestProfilePicture(e)),T)}updateProfilePicture(e,t){if(this.pictureCache.set(e,t),!t)return;let n=`<img src="${t}" class="avatar-img" />`;this.shadow.querySelectorAll(`[data-avatar-phone="${e}"]`).forEach(e=>{e.innerHTML=n})}clearAllTimers(){for(let e of this.timers.values())clearInterval(e);this.timers.clear(),this.timerStarts.clear(),this.stopInCallTimer()}destroy(){this.clearAllTimers(),this.host.remove()}},z=class extends e{constructor(e){super(),this.widget=null,this.audioConfig={sampleRate:16e3,channels:1},this.connected=!1,this.micStarted=!1,this.cameraStarted=!1,this.destroyed=!1,this.sdkId=``,this.contacts=[],this.externalCallIds=new Set,this._pendingExternalNumber=null,this.opts=e,this.state=new v,this.audio=new f(this.audioConfig.sampleRate,e.audioInputDeviceId,e.audioOutputDeviceId),this.video=new g,this.ws=new i(`https://call.z-api.io`,e.instanceId,e.getToken),this.ws.onJson=e=>this.handleJsonMessage(e),this.ws.onBinary=e=>this.handleBinaryMessage(e),this.ws.onConnectionChange=e=>this.handleConnectionChange(e),this.audio.onMicData=e=>{let t=new ArrayBuffer(1+e.byteLength);new Uint8Array(t)[0]=1,new Uint8Array(t,1).set(new Uint8Array(e)),this.ws.send(t)},this.audio.onAudioLevel=e=>{var t;this.emit(`audio:level`,e),(t=this.widget)==null||t.updateAudioLevel(e)},this.on(`video:frame`,e=>this.video.renderFrame(e)),this.video.onEncodedCameraFrame=(e,t,n,r,i,a)=>{let o=new ArrayBuffer(22+e.byteLength),s=new DataView(o);s.setUint8(0,3),s.setUint16(1,t,!0),s.setUint16(3,n,!0),s.setFloat64(5,r),s.setUint8(13,+!!i),s.setFloat64(14,a),new Uint8Array(o,22).set(new Uint8Array(e)),this.ws.send(o)},this.video.onCameraFrame=(e,t,n)=>{let r=this.rgbaToNv12(new Uint8Array(e),t,n),i=new ArrayBuffer(5+r.byteLength),a=new DataView(i);a.setUint8(0,2),a.setUint16(1,t,!0),a.setUint16(3,n,!0),new Uint8Array(i,5).set(r),this.ws.send(i)},e.autoWidget!==!1&&(this.widget=new R({position:e.position||`bottom-right`,theme:e.theme||{},showVideoDialButton:e.showVideoDialButton===!0,minimal:e.minimal===!0,onAccept:e=>this.accept(e),onReject:e=>this.reject(e),onMute:(e,t)=>this.mute(e,t),onCamera:e=>this.setCamera(!this.cameraStarted,e),onResume:()=>this.audio.resume(),onMakeCall:(e,t)=>this.makeCall(e,t),onRequestContacts:()=>this.requestContacts(),onRequestProfilePicture:e=>this.requestProfilePicture(e)}),this.video.setRemoteCanvas(this.widget.getRemoteCanvas())),this.ws.connect()}accept(e){console.log(`[ZAPICall] >> call:accept`,e),this.ws.sendJson({type:`call:accept`,callId:e}),this.startMicIfNeeded()}reject(e){console.log(`[ZAPICall] >> call:reject`,e),this.ws.sendJson({type:`call:reject`,callId:e})}mute(e,t){this.ws.sendJson({type:`call:mute`,muted:e,callId:t})}async setCamera(e,t){var n;this.ws.sendJson({type:`call:camera`,enabled:e,callId:t}),e?(await this.startCameraIfNeeded(),(n=this.widget)==null||n.showVideo(!0)):this.stopCamera()}isCameraActive(){return this.cameraStarted}makeCall(e,t=!1){var n,r,i;console.log(`[ZAPICall] >> call:make`,e,t?`(video)`:`(audio)`),this.audio.resume(),this.ws.sendJson({type:`call:make`,number:e,isVideo:t}),this.emit(`call:make`,e),(r=(n=this.opts).onMakeCall)==null||r.call(n,e),(i=this.widget)==null||i.openPanel(),this._pendingExternalNumber=e}getCalls(){return this.state.getAllCalls()}getActiveCall(){return this.state.getActiveCall()}isConnected(){return this.connected}getSdkId(){return this.sdkId}requestContacts(){this.ws.sendJson({type:`contacts:list`})}requestProfilePicture(e){this.ws.sendJson({type:`profile:picture`,phone:e})}getContacts(){return this.contacts}openWidget(){var e;(e=this.widget)==null||e.openPanel()}closeWidget(){var e;(e=this.widget)==null||e.closePanel()}destroy(){var e;this.destroyed||(this.destroyed=!0,this.ws.destroy(),this.audio.destroy(),this.video.destroy(),(e=this.widget)==null||e.destroy(),this.state.clear(),this.removeAllListeners())}static async getAudioDevices(){let e=await navigator.mediaDevices.enumerateDevices();return{inputs:e.filter(e=>e.kind===`audioinput`),outputs:e.filter(e=>e.kind===`audiooutput`)}}handleJsonMessage(e){var t,n,r,i,a,o,s,c,l,u,d,p,m,h,g,_,v,y,b,x,S;switch(e.type){case`connected`:this.sdkId=e.sdkId||``,e.audioConfig&&(e.audioConfig.sampleRate!==this.audioConfig.sampleRate&&(this.audio.destroy(),this.audio=new f(e.audioConfig.sampleRate,this.opts.audioInputDeviceId,this.opts.audioOutputDeviceId),this.audio.onMicData=e=>{let t=new ArrayBuffer(1+e.byteLength);new Uint8Array(t)[0]=1,new Uint8Array(t,1).set(new Uint8Array(e)),this.ws.send(t)},this.audio.onAudioLevel=e=>{var t;this.emit(`audio:level`,e),(t=this.widget)==null||t.updateAudioLevel(e)}),this.audioConfig=e.audioConfig);break;case`call:incoming`:{let i={callId:e.callId,from:e.from,notify:e.notify,isVideo:e.isVideo,isGroup:e.isGroup,state:e.state||`ringing`,timestamp:e.timestamp};this.state.addCall(i),this.emit(`call:incoming`,i),(n=(t=this.opts).onIncomingCall)==null||n.call(t,i),(r=this.widget)==null||r.updateCalls(this.state.getAllCalls(),this.connected);break}case`call:outgoing`:{let t={callId:e.callId,from:e.to,isVideo:e.isVideo,isGroup:!1,state:`calling`,timestamp:Date.now()};this.state.addCall(t),this.emit(`call:outgoing`,t),(i=this.widget)==null||i.updateCalls(this.state.getAllCalls(),this.connected),this.startMicIfNeeded(),this._pendingExternalNumber&&=(this.externalCallIds.add(e.callId),null);break}case`call:state`:if(!this.state.getCall(e.callId))break;if(this.state.updateState(e.callId,e.state),this.emit(`call:state`,e.callId,e.state),e.state===`accepted`||e.state===`active`){this.startMicIfNeeded();let t=this.state.getCall(e.callId);t!=null&&t.isVideo?((a=this.widget)==null||a.showVideo(!0),this.startCameraIfNeeded()):(this.stopCamera(),(o=this.widget)==null||o.showVideo(!1))}(s=this.widget)==null||s.updateCalls(this.state.getAllCalls(),this.connected);break;case`call:terminated`:{this.state.updateState(e.callId,`ended`),this.emit(`call:terminated`,e.callId,e.reason),(l=(c=this.opts).onCallTerminated)==null||l.call(c,e.callId),this.stopCamera(),this.video.clearCanvas(),(u=this.widget)==null||u.showVideo(!1),(d=this.widget)==null||d.showRemotePlaceholder(!1);let t=this.externalCallIds.has(e.callId);this.externalCallIds.delete(e.callId),setTimeout(()=>{var n,r;this.state.removeCall(e.callId),(n=this.widget)==null||n.updateCalls(this.state.getAllCalls(),this.connected),this.state.hasActiveCalls()||(this.audio.stopMic(),this.micStarted=!1,t&&((r=this.widget)==null||r.closePanel()))},3e3),(p=this.widget)==null||p.updateCalls(this.state.getAllCalls(),this.connected);break}case`call:video-state`:{this.state.updateIsVideo(e.callId,e.isVideo),this.emit(`call:video-state`,e.callId,e.isVideo);let t=this.state.getCall(e.callId);t&&(t.state===`accepted`||t.state===`active`)&&(e.isVideo?(m=this.widget)==null||m.showVideo(!0):(this.stopCamera(),(h=this.widget)==null||h.showVideo(!1))),(g=this.widget)==null||g.updateCalls(this.state.getAllCalls(),this.connected);break}case`call:peer-camera`:{this.emit(`call:peer-camera`,e.callId,e.enabled);let t=this.state.getCall(e.callId);t&&(t.state===`accepted`||t.state===`active`)&&(e.enabled||this.video.clearCanvas(),(_=this.widget)==null||_.showRemotePlaceholder(!e.enabled));break}case`call:claimed`:this.state.removeCall(e.callId),this.emit(`call:claimed`,e.callId),(v=this.widget)==null||v.updateCalls(this.state.getAllCalls(),this.connected);break;case`call:dismissed`:this.state.removeCall(e.callId),this.emit(`call:dismissed`,e.callId),(y=this.widget)==null||y.updateCalls(this.state.getAllCalls(),this.connected);break;case`contacts:list`:this.contacts=e.contacts||[],this.emit(`contacts:list`,this.contacts),(b=this.widget)==null||b.updateContacts(this.contacts);break;case`profile:picture`:this.emit(`profile:picture`,e.phone,e.url),(x=this.widget)==null||x.updateProfilePicture(e.phone,e.url);break;case`pong`:break;case`error`:e.command===`call:make`&&(this._pendingExternalNumber=null,this.emit(`call:make:error`,``,e.message||`UNKNOWN_ERROR`),(S=this.widget)==null||S.showMakeCallError(e.message||`UNKNOWN_ERROR`)),this.emit(`error`,Error(`${e.command}: ${e.message}`))}}handleBinaryMessage(e){if(e.byteLength<2)return;let t=new DataView(e),n=t.getUint8(0);if(n===1&&e.byteLength>=16){let n={width:t.getUint16(1,!0),height:t.getUint16(3,!0),format:t.getUint8(5),orientation:t.getUint8(6),isKeyFrame:t.getUint8(7)!==0,timestamp:t.getFloat64(8,!1),data:e.slice(16)};this.emit(`video:frame`,n);return}if(n===0&&e.byteLength%2==1){this.audio.playPcm(e.slice(1));return}this.audio.playPcm(e)}handleConnectionChange(e){var t,n,r;this.connected=e,e?this.emit(`connected`):this.emit(`disconnected`),(n=(t=this.opts).onConnectionChange)==null||n.call(t,e),(r=this.widget)==null||r.updateCalls(this.state.getAllCalls(),e)}async startCameraIfNeeded(){var e,t;if(!(this.cameraStarted||this.destroyed)){this.cameraStarted=!0,(e=this.widget)==null||e.setCameraState(!0);try{let e=document.createElement(`video`);e.style.display=`none`,document.body.appendChild(e),await this.video.startCamera(e,320,240,30)}catch(e){console.warn(`[ZAPICall] Camera start failed:`,e),this.cameraStarted=!1,(t=this.widget)==null||t.setCameraState(!1)}}}stopCamera(){var e;this.video.stopCamera(),this.cameraStarted=!1,(e=this.widget)==null||e.setCameraState(!1)}rgbaToNv12(e,t,n){let r=t*n,i=new Uint8Array(r+(r>>1));for(let r=0;r<n;r++)for(let n=0;n<t;n++){let a=(r*t+n)*4;i[r*t+n]=(66*e[a]+129*e[a+1]+25*e[a+2]+128>>8)+16}let a=r;for(let r=0;r<n;r+=2)for(let n=0;n<t;n+=2){let o=(r*t+n)*4;i[a++]=(-38*e[o]-74*e[o+1]+112*e[o+2]+128>>8)+128,i[a++]=(112*e[o]-94*e[o+1]-18*e[o+2]+128>>8)+128}return i}async startMicIfNeeded(){if(!(this.micStarted||this.destroyed)){this.micStarted=!0;try{await this.audio.startMic()}catch(e){this.emit(`error`,e instanceof Error?e:Error(String(e)))}}}};function B(e){return new z(e)}function V(e){let t=null,n,r=new Promise(e=>{n=e}),i=()=>{if(!t)return;let e=t;t=null,e.destroy(),n()},a=null;return t=new z({instanceId:e.instanceId,getToken:e.getToken,autoWidget:!0,minimal:!0,position:e.position,theme:e.theme,audioInputDeviceId:e.audioInputDeviceId,audioOutputDeviceId:e.audioOutputDeviceId,onCallTerminated:e=>{e===a&&i()}}),t.on(`call:outgoing`,e=>{a=e.callId}),t.on(`connected`,()=>{t?.makeCall(e.number,e.isVideo)}),t.on(`call:make:error`,()=>{i()}),{hangup:()=>{let e=t?.getActiveCall();e?t?.reject(e.callId):i()},mute:e=>t?.mute(e),setCamera:e=>{t?.setCamera(e)},done:r}}var H={init:B,call:V,Client:z};export{H as ZAPICall};