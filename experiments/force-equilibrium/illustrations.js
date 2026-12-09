import { point as P, gradient, line, disc, rect } from './drawing.js';

// The outlines use the same apparatus coordinates as the force origins.
const outlines=new Map();
function shape(ctx,outline,fill,stroke,width=1) {
  let path=outlines.get(outline);
  if(!path){path=new Path2D(outline);outlines.set(outline,path);}
  if(fill){ctx.fillStyle=fill;ctx.fill(path);}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(path);}
}
function oval(ctx,x,y,rx,ry,fill,rotation=0,stroke=null,width=1){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,rotation,0,2*Math.PI);
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}

export function drawSofa(ctx,grip) {
  const back=gradient(ctx,P(180,108),P(210,164),[[0,'#afc8b9'],[.30,'#92b6a7'],[.87,'#72988f'],[1,'#547b75']]);
  const seat=gradient(ctx,P(210,151),P(210,178),[[0,'#c1d3bc'],[.27,'#afc9ae'],[.62,'#8fac9c'],[.7,'#658b7d'],[1,'#739787']]);
  const arm=gradient(ctx,P(137,140),P(158,188),[[0,'#bcd3bb'],[.24,'#9dbda9'],[.7,'#7ca08f'],[1,'#527a71']]);
  const walnut=gradient(ctx,P(160,187),P(161,204),[[0,'#986d4e'],[.27,'#b48a63'],[.42,'#967154'],[1,'#644d43']]);
  const piping='#537a70',stitch='#c8d9c5';
  ctx.save();
  oval(ctx,216,202.5,92,2.2,'rgba(57,79,83,.13)');
  rect(ctx,143,184,147,20,2,walnut,'#715946');
  shape(ctx,'M147 194 Q168 191 197 194 T256 193 M246 197 Q268 196 286 197 M150 200 L284 200',null,'#795b45',.75);
  shape(ctx,'M135 154 Q140 119 150 114 Q159 105 174 106 L270 107 Q287 108 293 120 L299 159Z','#5d847c',piping,1.2);
  shape(ctx,'M143 153 L148 123 Q150 111 161 110 Q184 108 207 111 Q215 112 215 122 L213 150 Q213 156 205 156 L151 157 Q143 157 143 153Z',back,piping);
  shape(ctx,'M215 151 L217 122 Q217 110 227 110 Q251 108 269 112 Q280 113 283 122 L288 150 Q289 157 280 157 L225 157 Q216 157 215 151Z',back,piping);
  shape(ctx,'M148 147 L152 123 Q154 115 163 114 Q180 112 199 114 M221 145 L221 122 Q222 115 230 114 Q253 112 266 115',null,stitch,1.2);
  shape(ctx,'M158 149 Q168 151 178 150 M246 151 Q258 150 267 147',null,'#7d9f92',1);
  // A small removable cushion makes the two upholstered back panels easy to distinguish.
  ctx.save();ctx.translate(165,140);ctx.rotate(-.17);
  const fabric=gradient(ctx,P(-13,-13),P(13,11),[[0,'#e3b28a'],[.40,'#c98f69'],[1,'#a76c53']]);
  shape(ctx,'M-14 -10 Q-15 -15 -9 -15 Q2 -13 11 -15 Q16 -16 15 -9 L14 10 Q14 14 8 13 Q0 11 -10 14 Q-14 15 -13 9Z',fabric,'#aa775b');
  shape(ctx,'M-10 9 Q-2 7 8 9 M-10 -11 Q-3 -9 9 -11',null,'#e4b797',.8);ctx.restore();
  shape(ctx,'M130 159 L299 157 L298 184 Q296 190 289 191 L140 191 Q132 190 132 184Z','#557d71',piping);
  shape(ctx,'M145 159 Q150 153 159 152 L206 152 Q215 152 216 158 L214 169 Q214 175 206 176 L147 176Z',seat,piping);
  shape(ctx,'M216 158 Q215 152 226 152 L276 153 Q284 154 288 159 L284 175 L224 176 Q216 176 215 171Z',seat,piping);
  shape(ctx,'M149 167 Q182 170 211 167 M220 168 Q250 170 281 167',null,stitch,1.1);
  shape(ctx,'M126 164 Q125 150 132 144 Q137 138 147 141 Q154 143 155 151 L155 180 Q155 187 147 188 L136 187 Q126 186 126 178Z',arm,piping,1.3);
  shape(ctx,'M278 151 Q280 140 289 140 Q300 140 304 147 Q307 154 306 166 L305 180 Q304 187 296 188 L285 188 Q278 187 278 180Z',arm,piping,1.3);
  shape(ctx,'M130 160 Q129 147 136 145 Q142 143 147 146 M282 156 Q282 146 289 144 Q296 143 300 148',null,'#d7e2cf',1.4);
  shape(ctx,'M151 182 Q157 185 164 184 L270 184 Q274 184 277 182',null,'#86a493',1.4);
  // The hand compresses the plunger against the same point on the armrest.
  const nose=P(124,164);
  line(ctx,grip,nose,'#7a7469',3.5);line(ctx,grip,nose,'#d7c6a2',1.5);
  ctx.beginPath();ctx.moveTo(grip.x+5,164);
  for(let i=1;i<=10;i++)ctx.lineTo(grip.x+5+(nose.x-grip.x-8)*i/11,164+(i%2?-3:3));
  ctx.lineTo(nose.x-2,164);ctx.strokeStyle='#a87547';ctx.lineWidth=1.4;ctx.stroke();
  rect(ctx,123,158,3,12,1,'#986848');
  ctx.restore();
}

function leaf(ctx,x,y,rotation,size,tone) {
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(size,size);
  shape(ctx,'M0 0 Q5 -7 16 -4 Q12 3 5 2 Q2 2 0 0Z',tone,'#527563',.65);
  shape(ctx,'M1 0 Q7 -1 13 -3',null,'#adbe91',.65);ctx.restore();
}
function branch(ctx){
  const bark=gradient(ctx,P(70,35),P(64,90),[[0,'#a48060'],[.38,'#b39472'],[.66,'#947256'],[1,'#765b48']]);
  shape(ctx,'M-3 12 Q36 19 79 45 Q138 78 201 77 Q249 80 287 66 Q307 58 335 55 Q309 62 290 71 Q255 86 209 86 Q137 92 71 57 Q25 35 -3 32Z',bark,'#795e49',1.1);
  shape(ctx,'M84 51 Q113 50 132 27 Q143 20 155 20 Q140 26 136 31 Q114 57 93 58Z','#947556','#806449',.85);
  shape(ctx,'M267 74 Q289 75 308 80 Q322 81 335 77 Q322 84 308 83 Q287 79 266 79Z','#927758','#84684e',.75);
  shape(ctx,'M2 20 Q42 28 74 48 M62 46 Q94 67 126 72 M131 76 Q157 83 182 82 M239 82 Q262 80 281 74 M33 31 Q44 29 56 38 Q63 42 67 44 M93 55 Q111 51 120 43',null,'#c3a17c',1.4);
  shape(ctx,'M12 29 Q28 33 45 41 M92 61 Q112 70 127 71 M153 82 Q165 85 184 83 M243 80 Q252 80 259 77',null,'#775b49',.85);
  for(const spec of [[117,43,-1.5,1.15,'#779476'],[130,31,-.13,1.1,'#789b78'],[143,24,-.8,.82,'#91aa7f'],[132,33,1.0,.65,'#9bb38b'],[290,67,-1.12,.98,'#799879'],[317,59,-.84,.97,'#839e74'],[324,79,-.48,.82,'#94aa80'],[307,80,.73,.92,'#739276']])leaf(ctx,...spec);
}
export function drawMonkey(ctx,grasp){
  ctx.save();
  branch(ctx);
  const outline='#835943';
  const fur=gradient(ctx,P(191,119),P(237,195),[[0,'#d69f6b'],[.36,'#c39161'],[.69,'#b0794f'],[1,'#95603e']]);
  const belly=gradient(ctx,P(195,151),P(224,189),[[0,'#f2cda2'],[.57,'#dfb286'],[1,'#ca976d']]);
  const face=gradient(ctx,P(194,117),P(220,151),[[0,'#f7dbac'],[.63,'#edc495'],[1,'#dba87c']]);
  // Tail and the farther limbs pass behind the body.
  shape(ctx,'M221 177 C238 181 251 198 270 193 C285 189 287 174 281 169 C277 165 270 167 272 172 C273 174 277 175 278 173 C279 179 268 180 266 172 C263 160 279 156 287 165 C298 180 288 199 269 203 C248 207 231 195 218 190Z',fur,outline,1.1);
  shape(ctx,'M239 190 Q255 201 269 198 Q285 194 288 181',null,'#d7a477',1.4);
  shape(ctx,'M216 173 Q229 176 232 189 Q233 196 241 202 Q246 205 250 204 Q256 204 254 207 Q251 212 241 211 Q229 211 222 198 L211 187Z','#a97250',outline,1.15);
  shape(ctx,'M236 198 Q241 203 247 204 Q253 203 254 207 Q252 211 247 211 L242 209Z','#d7aa86','#986e54',.8);
  shape(ctx,'M196 149 Q186 148 180 158 Q174 165 167 162 Q160 159 159 153 Q157 150 154 152 Q149 158 155 166 Q163 176 176 174 Q189 173 201 161Z',fur,outline,1.05);
  shape(ctx,'M158 158 Q152 155 152 150 Q153 148 155 151 L158 153 Q157 146 159 146 Q162 146 162 153 Q164 149 166 151 Q167 153 163 160Z','#e8be94',outline,.95);
  shape(ctx,'M213 149 Q217 139 224 126 Q229 117 227 108 Q225 100 216 88 Q212 82 215 78 Q219 77 223 83 Q236 96 240 110 Q245 126 233 146 L226 157Z',fur,outline,1.2);
  shape(ctx,'M231 127 Q238 115 232 103 Q229 96 224 91',null,'#e0af7e',1.5);
  shape(ctx,'M200 144 Q190 149 190 164 Q188 179 197 189 Q209 198 223 189 Q234 179 231 163 Q230 149 219 145Z',fur,outline,1.2);
  shape(ctx,'M200 152 Q190 162 196 177 Q201 188 211 188 Q221 186 223 177 Q225 162 217 153 Q213 156 210 152 Q206 156 206 152Z',belly,null);
  shape(ctx,'M205 187 Q201 199 190 203 Q180 205 173 197 Q168 192 170 187 Q172 185 174 188 Q173 184 175 184 Q178 184 180 191 Q187 197 194 183Z',fur,outline,1);
  shape(ctx,'M181 195 Q177 197 173 193 Q168 190 169 186 Q171 183 173 188 Q172 181 175 181 Q178 182 179 189 Q180 185 182 187 Q184 190 181 195Z','#e6b68d',outline,.95);
  // Cheeks, muzzle and ears have distinct contours, kept clear of the force lines.
  oval(ctx,189.5,131.5,8,10,'#bb8258',-.35,outline,1.05);
  oval(ctx,189.4,132.5,4.6,6.3,'#dfaa80',-.35);
  oval(ctx,232.5,128,7.5,9.2,'#b77a50',.28,outline,1.05);
  oval(ctx,233.4,128.3,4.5,5.8,'#dbaa7f',.28);
  shape(ctx,'M187 131 Q183 120 190 113 Q194 106 204 105 Q201 103 201 100 Q207 101 211 105 Q215 100 223 102 Q222 105 219 107 Q233 108 235 121 Q238 134 228 145 Q215 157 201 150 Q191 146 187 137 L185 138Z',fur,outline,1.25);
  shape(ctx,'M191 129 Q190 119 197 116 Q205 111 211 119 Q216 113 223 116 Q231 120 228 128 Q226 132 224 134 Q227 141 220 146 Q209 152 199 145 Q192 141 193 135Z',face,'#ad7d58',.85);
  shape(ctx,'M195 132 Q201 127 209 130 Q217 126 222 131 Q227 136 222 142 Q214 148 205 144 Q195 141 195 132Z','#f1cf9f',null);
  shape(ctx,'M196 122 Q199 119 203 120 M216 119 Q220 116 223 119',null,'#946c50',1.3);
  oval(ctx,201.4,125.7,2.15,2.8,'#493c32');oval(ctx,219,123.9,2.15,2.75,'#493c32');
  disc(ctx,P(202,124.8),.7,'#fff5dd');disc(ctx,P(219.7,123),.7,'#fff5dd');
  shape(ctx,'M205 130 Q209 127 214 129 Q216 131 213 133 Q208 135 205 132Z','#967056');
  shape(ctx,'M209 136 Q212 140 218 135',null,'#925f49',1.1);
  // Fingers curl over the branch at the exact point used for the upward tension.
  ctx.save();ctx.translate(grasp.x,grasp.y);
  shape(ctx,'M-2 5 Q-7 3 -7 -2 Q-7 -7 -4 -8 Q-2 -8 -3 -4 Q-1 -10 1 -9 Q3 -9 1 -3 Q4 -9 6 -7 Q8 -6 5 -1 Q8 -4 9 -2 Q10 2 5 7 Q1 9 -2 5Z','#edc298',outline,1);
  shape(ctx,'M-4 1 Q-2 2 0 0 M1 2 Q4 2 5 -1',null,'#bd906d',.8);ctx.restore();
  ctx.restore();
}

export function drawBucket(ctx,body){
  ctx.save();ctx.translate(body.x,body.y);
  const steel=gradient(ctx,P(-22,0),P(22,4),[[0,'#53798a'],[.2,'#9cb7bd'],[.38,'#d0dcda'],[.64,'#93adb4'],[1,'#597c8b']]);
  shape(ctx,'M-22 23 C-22 10 -10 0 0 0 C12 0 22 11 22 23',null,'#546f7d',2.8);
  shape(ctx,'M-21 21 C-20 11 -11 3 -3 2',null,'#ebf3ef',.9);
  shape(ctx,'M-23 21 C-21 25 21 25 23 21 L17 55 Q13 61 -1 61 Q-14 61 -17 55Z',steel,'#536e79',1.3);
  oval(ctx,0,21,23,4.5,'#688d9b',0,'#58727e',1.1);
  oval(ctx,0,21.4,19.3,2.6,'#86c2cc',0,'#c9e7e8',.75);
  shape(ctx,'M-19 47 Q-2 53 19 47 M-16 54 Q-1 58 16 54',null,'#718e98',1);
  shape(ctx,'M-14 27 L-11 47 M-10 29 L-8 41',null,'rgba(255,255,255,.52)',1.1);
  for(const x of [-20,20])disc(ctx,P(x,24),1.7,'#dbdedd','#698393',.7);
  ctx.restore();
}
