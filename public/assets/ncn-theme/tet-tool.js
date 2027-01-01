export const TET_TOOL={
  id:'tet-2027',
  title:'Tết Giảm Sốc 2027',
  description:'42 mẫu Tết: popup, sticker và trang trí. Nhập trực tiếp trên mẫu, in màu hoặc trắng đen theo khổ A4.',
  href:'/tet/',
  group:'in-an',icon:'sticker',tone:'coral',access:'public'
};

// Keep the print shortcut beside Popup in every catalogue, including old shells.
export function withTetTool(tools=[]){
  const list=tools.filter(tool=>tool?.id!==TET_TOOL.id);
  const position=list.findIndex(tool=>tool?.id==='popup-a7');
  list.splice(position<0?list.length:position+1,0,TET_TOOL);
  return list;
}
