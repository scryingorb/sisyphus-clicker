// Preserve interactive SVG nodes while live counters change. Replacing an entire
// layer ten times per second disconnects focused controls and races pointer input.
const key=node=>node.nodeType===1?node.getAttribute('id'):null
const compatible=(a,b)=>a.nodeType===b.nodeType&&a.nodeName===b.nodeName&&key(a)===key(b)

function syncNode(target,source){
 if(target.nodeType!==1){if(target.nodeValue!==source.nodeValue)target.nodeValue=source.nodeValue;return}
 for(const attr of [...target.attributes])if(!source.hasAttributeNS(attr.namespaceURI,attr.localName))target.removeAttributeNS(attr.namespaceURI,attr.localName)
 for(const attr of [...source.attributes])if(target.getAttributeNS(attr.namespaceURI,attr.localName)!==attr.value)target.setAttributeNS(attr.namespaceURI,attr.name,attr.value)
 syncChildren(target,source)
}
function syncChildren(target,source){
 const oldKeys=new Map([...target.childNodes].filter(n=>key(n)).map(n=>[key(n),n]))
 let index=0
 for(const next of [...source.childNodes]){
   let prior=target.childNodes[index]
   if(!prior||!compatible(prior,next)){
     const existing=oldKeys.get(key(next))
     if(existing&&compatible(existing,next)){
       target.insertBefore(existing,prior||null);prior=existing
     }else{
       prior=next.cloneNode(true);target.insertBefore(prior,target.childNodes[index]||null);index++;continue
     }
   }
   syncNode(prior,next);index++
 }
 while(target.childNodes.length>index)target.lastChild.remove()
}
export function updateSvgLayer(target,html){
 const source=document.createElementNS('http://www.w3.org/2000/svg','g')
 source.innerHTML=html
 syncChildren(target,source)
}
