// No order, profile, payment or message data travels through this channel.
 // The authenticated API remains the only source of user-visible data.
export class LiveUpdates {
  constructor(ctx) { this.ctx=ctx; }
  async fetch(request) {
    const path=new URL(request.url).pathname;
    if(path==="/connect"&&request.headers.get("Upgrade")?.toLowerCase()==="websocket"){
      const pair=new WebSocketPair();
      const [client,server]=Object.values(pair);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({until:Date.now()+300000});
      server.send("changed");
      return new Response(null,{status:101,webSocket:client});
    }
    if(path==="/signal"&&request.method==="POST"){
      for(const socket of this.ctx.getWebSockets()){
        try{
          if((socket.deserializeAttachment()?.until||0)<=Date.now())socket.close(1000,"Reconnect");
          else socket.send("changed");
        }catch{}
      }
      return new Response(null,{status:204});
    }
    return new Response(null,{status:404});
  }
  webSocketMessage(socket){socket.close(1008,"Read-only connection");}
  webSocketClose(socket,code,reason){try{socket.close(code,reason);}catch{}}
  webSocketError(socket){try{socket.close(1011,"Connection error");}catch{}}
}
