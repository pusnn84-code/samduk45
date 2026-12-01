export const highlightColorIds=["yellow","green","blue","pink","purple"] as const;
export type HighlightColor=typeof highlightColorIds[number];
export const highlightColors=[
 {id:"yellow",label:"노랑",fill:"#fff1b0",ink:"#c69c20"},
 {id:"green",label:"초록",fill:"#d9f2cf",ink:"#5f9e68"},
 {id:"blue",label:"하늘",fill:"#c6e9fa",ink:"#4e9abc"},
 {id:"pink",label:"분홍",fill:"#fbdbe8",ink:"#be7193"},
 {id:"purple",label:"보라",fill:"#e0d6f5",ink:"#9479be"},
] as const;
