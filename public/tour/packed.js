// The static host just serves ordinary bytes. Restore each original file
// in a preallocated buffer so the GLB parser gets the same data as locally.
const assets={"d1/floor.bin":[1720320,[["bc84c5d6f0214762af.bin",0,1720320]]],"d1/gi-full.bin":[2911104,[["5a8dc7687b741010db.bin",0,2911104]]],"d1/gi.bin":[2911104,[["569ece95970b8ae9a9.bin",0,2911104]]],"d1/interior.glb":[49079528,[["a3d450d04342e7ad49.bin",0,2097152],["2786ce5283e39705e3.bin",2097152,2097152],["310525293f8f924685.bin",4194304,2097152],["28b85575142d5a3f4c.bin",6291456,2097152],["e8631de3a95e6c3194.bin",8388608,4194304],["3d436d407d004e2d0f.bin",12582912,4194304],["08b3fc7e36b42e8058.bin",16777216,4194304],["31c7cce4d0cb2d6389.bin",20971520,4194304],["28dce99c671ade68ee.bin",25165824,4194304],["023c37ca90da096a55.bin",29360128,4194304],["2dbeb02fb65f9b37ee.bin",33554432,3881274],["793146a5f96583fbf3.bin",37435706,3881274],["3231d86ab4218b8d97.bin",41316980,3881274],["9a0ddd3b5293b83eca.bin",45198254,3881274]]],"d1/pieces.bin":[1674557,[["69a01eedd1f561086b.bin",0,1674557]]],"d1/sun.bin":[2097152,[["a58d87ce2644efc166.bin",0,2097152]]],"estate-gi.bin":[22302720,[["027b756ef9919c7015.bin",0,4194304],["3cfd40b4d2d5fd0153.bin",4194304,4194304],["c8268c6a130c55a846.bin",8388608,4194304],["180a031b319925685b.bin",12582912,4194304],["2edd3ab51c4f543281.bin",16777216,5525504]]],"estate-ground.bin":[10485760,[["c71d2e8dd8d7c3b240.bin",0,10485760]]],"estate-sun.bin":[37748736,[["cb198a772dd124485b.bin",0,8388608],["d79d8b1b5cacf72c47.bin",8388608,4194304],["e358945243c8f43bd3.bin",12582912,4194304],["a39d7726ad5a0ce738.bin",16777216,4194304],["30a1c931b718b02066.bin",20971520,4194304],["78688e63abd2306a3d.bin",25165824,8388608],["6844adac2820cdf9b9.bin",33554432,4194304]]],"facade-v33/housing-ao.bin":[4719993,[["be1216d5e54714d2ae.bin",0,1179998],["7aa1889239b4ef4265.bin",1179998,1179998],["4be3741c44e8ca96d0.bin",2359996,1179998],["a25fda300ffb0d7440.bin",3539994,1179999]]],"guanxi.glb":[294283620,[["3559d466d357fc48c9.bin",0,4194712],["f3cd673b4e4dc50a08.bin",4194712,4194304],["aa911ef4ef1fc9e7dc.bin",8389016,2097152],["a1f98fa2537b42ced3.bin",10486168,2097152],["7d6d186df39c50dd4c.bin",12583320,4194304],["61236bfd120d3da417.bin",16777624,4194304],["61e757e352f8d2df65.bin",20971928,4194304],["dbc32524ca40709d72.bin",25166232,2097152],["591b786f4dd374d2be.bin",27263384,2097152],["c529fbbc5226569647.bin",29360536,4194304],["93d2f53d3beadb4bf5.bin",33554840,4194304],["2777ff7eb3ddd4fc39.bin",37749144,4194304],["f032b996bb83ed5252.bin",41943448,8388608],["709943931acc79868e.bin",50332056,8388608],["35b2ed76746b92d766.bin",58720664,8388608],["531004416917ac5533.bin",67109272,4194304],["f3682faeff6a85602a.bin",71303576,4194304],["4d6be36fd29b8e2ebd.bin",75497880,8388608],["5be7932a89bfa065ac.bin",83886488,8388608],["120c81082ff7a8b6f4.bin",92275096,8388608],["dd580f4a9cd1739d65.bin",100663704,8388608],["9823fdb007a47b8d60.bin",109052312,8388608],["0566626aa96b4f6358.bin",117440920,8388608],["483bfa726a6db3fae3.bin",125829528,8388608],["3b90d27fbeae250f31.bin",134218136,8388608],["7244b315feb5c37d1c.bin",142606744,8388608],["fa1b56a085aab948e8.bin",150995352,8388608],["a5fa37e75008d15e80.bin",159383960,8388608],["56d00881c6f5d1a8a2.bin",167772568,8388608],["8e2ddbe822b2c2f299.bin",176161176,4194304],["ba8c9c4f8b922d57b0.bin",180355480,2097152],["045f124667bf34e3aa.bin",182452632,2097152],["740b6c6d7f0c972962.bin",184549784,2097152],["52ece82cc45b55708b.bin",186646936,2097152],["ebc1ffd1de460d7c9b.bin",188744088,2097152],["3f858c39f4626e6a26.bin",190841240,2097152],["dcde0f9fdd0b6f91fe.bin",192938392,2097152],["3b9dde0bd475cf17bf.bin",195035544,2097152],["5582eabbdb38598085.bin",197132696,2097152],["543057fed29b10f0c3.bin",199229848,2097152],["6717a8c3fc57511d40.bin",201327000,2097152],["73f7b8ef19d4019e96.bin",203424152,2097152],["5300ee3efc62f8ff17.bin",205521304,2097152],["568069beb9ac1ef058.bin",207618456,2097152],["75d842c9728342db15.bin",209715608,2097152],["182da504b7fd230232.bin",211812760,2097152],["2f8fc9fea2539e0c4f.bin",213909912,2097152],["10e380237beb5833de.bin",216007064,2097152],["c51504bffd411672c3.bin",218104216,2097152],["378aa533ea6ff641ff.bin",220201368,2097152],["aaaf3035e7bd325c0e.bin",222298520,2097152],["616d47082e49568543.bin",224395672,2097152],["739d00b336ad993ea0.bin",226492824,2097152],["8da198f10e20043693.bin",228589976,2097152],["edd2cb4a9e7dc3b4f8.bin",230687128,2097152],["764dbcdb0045cbb072.bin",232784280,2097152],["fee837f85fe7e23d43.bin",234881432,2097152],["7dc42322098f316081.bin",236978584,2097152],["f3d9d0c4e40ec25cf5.bin",239075736,2097152],["1c7cab3ddac9563caf.bin",241172888,2097152],["11d60c774c8cf2f90b.bin",243270040,4194304],["fd0997abc2b1987c8b.bin",247464344,2097152],["7755f6606708223fb4.bin",249561496,2097152],["46027a378393a84e7e.bin",251658648,2097152],["564325de8606dce536.bin",253755800,2097152],["e28bc2c6ac5cba3646.bin",255852952,4194304],["d9de3d2a4e14c025bb.bin",260047256,2097152],["62e8186ceb29587805.bin",262144408,2097152],["060b387046973109ee.bin",264241560,2097152],["ec744d69e8f97d0388.bin",266338712,2097152],["8a8edcf4316b140559.bin",268435864,2097152],["75a2cd5c66fd0f202f.bin",270533016,2097152],["b46b9f0c299b03feba.bin",272630168,1048576],["2b2516776f73b5f778.bin",273678744,1048576],["461620309ed0367520.bin",274727320,2097152],["48a0a04096b5795b65.bin",276824472,2097152],["c12c73f3e80e8c5048.bin",278921624,2097152],["526ee2253231b36acc.bin",281018776,2097152],["c4e07334a2930642d5.bin",283115928,2097152],["986b4508fd702fdab5.bin",285213080,4535270],["c80099b7afa6496f95.bin",289748350,2267635],["838e95d1eb348ae71c.bin",292015985,1133817],["b09e782d3fabfb2846.bin",293149802,1133818]]],"walk-grid.bin":[5023516,[["1d5466d61c0d0d4c99.bin",0,5023516]]]};
function key(url){return url.split('?')[0].replace(/^\.\//,'');}
async function decode(part,dest,progress){
    const [name,offset,length]=part;
    for(let attempt=0;attempt<3;attempt++){
        try{
            const r=await globalThis.fetch(new URL('assets/'+name, import.meta.url),{cache:attempt?'reload':'default'});
            if(!r.ok)throw Error('HTTP '+r.status);
            const stream=r.body.pipeThrough(new DecompressionStream('gzip'));
            const reader=stream.getReader();
            let n=0;
            for(;;){
                const {value,done}=await reader.read();
                if(done)break;
                if(n+value.byteLength>length)throw Error('数据长度异常');
                dest.set(value,offset+n);
                n+=value.byteLength;
            }
            if(n!==length)throw Error('文件不完整');
            progress(n);
            return;
        }catch(e){
            if(attempt===2)throw Error('无法读取 '+name+'，请刷新重试。'+e.message);
            await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
        }
    }
}
async function readPacked(url,onProgress){
    if(!globalThis.DecompressionStream)throw Error('请使用新版 Chrome、Edge 或 Safari 打开。');
    const [total,parts]=assets[key(url)];
    const dest=new Uint8Array(total);
    let loaded=0,cursor=0;
    const worker=async()=>{
        while(cursor<parts.length){
            await decode(parts[cursor++],dest,n=>{
                loaded+=n;
                onProgress?.({loaded,total});
            });
        }
    };
    await Promise.all(Array.from({length:Math.min(4,parts.length)},worker));
    return dest.buffer;
}
export async function packedGLB(loader,url,onProgress){
    const bytes=await readPacked(url,onProgress);
    return loader.parseAsync(bytes,url.slice(0,url.lastIndexOf('/')+1));
}
export async function assetFetch(url,options){
    if(typeof url!=='string'||!Object.hasOwn(assets,key(url)))return globalThis.fetch(url,options);
    const bytes=await readPacked(url);
    return {ok:true,status:200,arrayBuffer:async()=>bytes};
}
