// Reassemble only the batches needed by an apartment. Keep decompression
// and all bulk copies off the camera/input thread.
async function unpack(name){
    const r=await fetch(name)
    if(!r.ok)throw Error('园景资源读取失败')
    return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
async function build(){
    const data=await unpack('./park.bin?v=3.2')
    const end=4+new DataView(data.buffer).getUint32(0,true)
    const {size,chunks,own}=JSON.parse(new TextDecoder().decode(data.subarray(4,end)))
    const out=new Uint8Array(size)
    function write(bytes,spans){
        for(const [src,dst,n] of spans){
            if(src+n>bytes.length)throw Error('园景数据不完整')
            out.set(bytes.subarray(src,src+n),dst)
        }
    }
    write(data.subarray(end),own)
    const names=Object.keys(chunks)
    let done=0,next=0
    async function take(){
        while(next<names.length){
            const name=names[next++]
            write(await unpack('../tour/assets/'+name),chunks[name])
            postMessage({progress:++done/names.length})
        }
    }
    await Promise.all(Array.from({length:5},take))
    postMessage({bytes:out.buffer},[out.buffer])
}
build().catch(err=>postMessage({error:err.message}))

