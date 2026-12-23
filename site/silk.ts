import vertex from './silk.vert?raw'
import fragment from './silk.frag?raw'

export function createSilk(canvas: HTMLCanvasElement){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'})
  if(!gl) return null
  const program=gl.createProgram()!
  for(const [stage,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const shader=gl.createShader(stage)!
    gl.shaderSource(shader,source.trim())
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      const reason=gl.getShaderInfoLog(shader)
      gl.deleteShader(shader)
      gl.deleteProgram(program)
      throw new Error(reason??'Shader incompatível')
    }
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const vertices=[],indices=[]
  const cols=180,rows=124
  for(let i=0;i<=cols;i++){
    for(let j=0;j<=rows;j++){
      vertices.push(3.2*i/cols-1.6,2*j/rows-1)
      if(i<cols&&j<rows){
        const a=i*(rows+1)+j,b=a+rows+1
        indices.push(a,b,b+1,a,b+1,a+1)
      }
    }
  }
  const vbo=gl.createBuffer(),ibo=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  const time=gl.getUniformLocation(program,'time'),pointer=gl.getUniformLocation(program,'pointer')
  const layer=gl.getUniformLocation(program,'layer'),narrow=gl.getUniformLocation(program,'narrow')
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0,0,0,0)
  return {
    resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight
      const scale=Math.min(window.devicePixelRatio||1,1.65,Math.sqrt(1700000/Math.max(1,w*h)))
      canvas.width=Math.round(w*scale)
      canvas.height=Math.round(h*scale)
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform1f(narrow,Math.min(1,Math.max(0,(1000-w)/600)))
    },
    draw(t:number,x:number,y:number){
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform1f(time,t)
      gl.uniform2f(pointer,x,y)
      for(const depth of [0,1]){
        gl.uniform1f(layer,depth)
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
      }
    },
    destroy(){
      gl.deleteBuffer(vbo)
      gl.deleteBuffer(ibo)
      gl.deleteProgram(program)
    }
  }
}
