const express=require("express"),http=require("http"),{Server}=require("socket.io"),crypto=require("crypto"),path=require("path");
const app=express(),server=http.createServer(app),io=new Server(server);app.use(express.static(path.join(__dirname,"public")));
const rooms=new Map(),PORT=process.env.PORT||3000;
const raw=[
["Fußball",100,"Wie viele Spieler stehen bei einem Team zu Spielbeginn auf dem Platz?",["9","10","11","12"],2],
["Fußball",300,"Welches Land gewann die Fußball-WM 2014?",["Argentinien","Deutschland","Brasilien","Spanien"],1],
["Fußball",500,"Wie lange dauert ein reguläres Fußballspiel ohne Nachspielzeit?",["80 Minuten","90 Minuten","100 Minuten","120 Minuten"],1],
["Fußball",800,"Welcher Verein spielt im Camp Nou?",["Real Madrid","Atlético Madrid","FC Barcelona","FC Sevilla"],2],
["Fußball",1000,"Wer wird oft „Der Kaiser“ genannt?",["Gerd Müller","Franz Beckenbauer","Lothar Matthäus","Miroslav Klose"],1],
["YouTuber",100,"Welche Plattform ist vor allem für Videos bekannt?",["Twitch","YouTube","Discord","Spotify"],1],
["YouTuber",300,"Wer betreibt den bekannten Minecraft-Kanal Paluten?",["Paluten","Gronkh","Rewinside","Trymacs"],0],
["YouTuber",500,"Welche Farbe ist eng mit dem MrBeast-Logo verbunden?",["Grün","Pink","Blau","Orange"],2],
["YouTuber",800,"Wie heißt der YouTube-Kanal von Felix von der Laden?",["Dner","Felix von der Laden","Fvdl","DnerTV"],1],
["YouTuber",1000,"Welche Plattform hieß ursprünglich Justin.tv?",["YouTube","TikTok","Twitch","Kick"],2],
["Filme/Serien",100,"Wie heißt der Zauberschüler aus der bekannten Filmreihe?",["Frodo","Harry Potter","Percy Jackson","Peter Pan"],1],
["Filme/Serien",300,"In welcher Serie gibt es die Stadt Hawkins?",["Dark","Stranger Things","Wednesday","The Boys"],1],
["Filme/Serien",500,"Wie heißt Supermans Heimatplanet?",["Tatooine","Krypton","Asgard","Pandora"],1],
["Filme/Serien",800,"Wer führte Regie bei „Pulp Fiction“?",["Steven Spielberg","Christopher Nolan","Quentin Tarantino","Martin Scorsese"],2],
["Filme/Serien",1000,"Wie heißt Baby Yoda in The Mandalorian?",["Yaddle","Grogu","Gizmo","Gungi"],1],
["Essen & Trinken",100,"Aus welchem Land stammt Sushi ursprünglich?",["China","Japan","Thailand","Vietnam"],1],
["Essen & Trinken",300,"Was ist die Basis von klassischem Hummus?",["Linsen","Kichererbsen","Bohnen","Erbsen"],1],
["Essen & Trinken",500,"Welches Getränk wird aus fermentierten Trauben hergestellt?",["Bier","Cider","Wein","Sake"],2],
["Essen & Trinken",800,"Was ist die Hauptzutat von Guacamole?",["Avocado","Gurke","Erbsen","Zucchini"],0],
["Essen & Trinken",1000,"Welche dieser Nüsse ist botanisch eine Steinfrucht?",["Haselnuss","Mandel","Walnuss","Cashew"],1]
];
const qs=raw.map((q,id)=>({id,category:q[0],points:q[1],text:q[2],options:q[3],correct:q[4]}));
const state=r=>({code:r.code,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,score:p.score,online:p.online})),current:r.current,status:r.status,revealed:r.revealed,answered:[...r.answered],buzzer:r.buzzer,timerEnds:r.timerEnds});
const send=r=>io.to(r.code).emit("state",state(r)),room=s=>rooms.get(s.data.room),host=(s,r)=>r&&s.data.role==="host"&&s.data.room===r.code;
io.on("connection",s=>{
s.on("createRoom",({pin}={})=>{let code=crypto.randomBytes(3).toString("hex").toUpperCase(),r={code,pin:String(pin||"1234"),players:new Map(),current:null,status:"lobby",revealed:false,answered:new Set(),buzzer:null,timerEnds:null};rooms.set(code,r);s.join(code);s.data={room:code,role:"host"};s.emit("created",{code});send(r)});
s.on("hostReconnect",({code,pin}={})=>{let r=rooms.get(String(code||"").toUpperCase());if(!r||r.pin!==String(pin||""))return s.emit("errorMessage","Raumcode oder PIN falsch.");s.join(r.code);s.data={room:r.code,role:"host"};send(r)});
s.on("watchRoom",code=>{let r=rooms.get(String(code||"").toUpperCase());if(!r)return s.emit("errorMessage","Raum nicht gefunden.");s.join(r.code);s.data={room:r.code,role:"observer"};s.emit("state",state(r))});
s.on("joinRoom",({code,name}={})=>{let r=rooms.get(String(code||"").toUpperCase());name=String(name||"").trim().slice(0,20);if(!r)return s.emit("errorMessage","Raum nicht gefunden.");if(!name)return s.emit("errorMessage","Bitte Namen eingeben.");if(r.players.size>=8)return s.emit("errorMessage","Raum voll (max. 8 Spieler).");if([...r.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase()))return s.emit("errorMessage","Name bereits vergeben.");r.players.set(s.id,{id:s.id,name,score:0,online:true});s.join(r.code);s.data={room:r.code,role:"player"};s.emit("joined",{code:r.code,id:s.id});send(r)});
s.on("selectQuestion",id=>{let r=room(s);if(!host(s,r))return;let q=qs.find(q=>q.id===+id);if(!q)return;r.current=q;r.status="question";r.revealed=false;r.answered.clear();r.buzzer=null;r.timerEnds=null;send(r)});
s.on("clearQuestion",()=>{let r=room(s);if(!host(s,r))return;r.current=null;r.status="lobby";r.revealed=false;r.answered.clear();r.buzzer=null;r.timerEnds=null;send(r)});
s.on("revealAnswer",()=>{let r=room(s);if(!host(s,r)||!r.current)return;r.revealed=true;send(r)});
s.on("award",({playerId,points}={})=>{let r=room(s);if(!host(s,r))return;let p=r.players.get(playerId);if(!p)return;p.score=Math.max(0,p.score+Math.max(-5000,Math.min(5000,+points||0)));send(r)});
s.on("submitAnswer",i=>{let r=room(s);if(!r||s.data.role!=="player"||!r.current||r.revealed||r.answered.has(s.id))return;r.answered.add(s.id);s.emit("answerReceived",{correct:+i===r.current.correct});send(r)});
s.on("buzz",()=>{let r=room(s);if(!r||s.data.role!=="player"||!r.current||r.revealed||r.buzzer)return;r.buzzer={id:s.id,name:r.players.get(s.id)?.name||"Spieler"};send(r)});
s.on("startTimer",sec=>{let r=room(s);if(!host(s,r))return;r.timerEnds=Date.now()+Math.max(5,Math.min(180,+sec||30))*1000;send(r)});
s.on("endGame",()=>{let r=room(s);if(!host(s,r))return;r.status="finished";r.current=null;send(r)});
s.on("resetGame",()=>{let r=room(s);if(!host(s,r))return;for(let p of r.players.values())p.score=0;r.current=null;r.status="lobby";r.revealed=false;r.answered.clear();r.buzzer=null;r.timerEnds=null;send(r)});
s.on("disconnect",()=>{let r=room(s);if(r&&r.players.has(s.id)){r.players.get(s.id).online=false;send(r)}});
});
app.get("/api/questions",(req,res)=>res.json(qs.map(({id,category,points,text})=>({id,category,points,text}))));
server.listen(PORT,()=>console.log("NEON QUIZ auf Port "+PORT));
