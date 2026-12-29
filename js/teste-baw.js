// Tamanhos e valores inventados.
export const PRODUTOS_BAW = [
  { nome: 'Camiseta BR Regular Bad Decisions', cat: 'camisetas', tamanhos: ['P', 'M', 'G', 'GG'], cor: 'Preta', foto: 'baw-camiseta-decisions.webp', ficticio: 'R$ 139,90' },
  { nome: 'Camiseta BR Regular New Year', cat: 'camisetas', tamanhos: ['P', 'M', 'G', 'GG'], cor: 'Branca', foto: 'baw-camiseta-newyear.webp', ficticio: 'R$ 129,90' },
  { nome: 'Moletom BAW R Colors', cat: 'moletons', tamanhos: ['M', 'G', 'GG'], cor: 'Azul-marinho', foto: 'baw-moletom.webp', ficticio: 'R$ 289,90' },
  { nome: 'Explorer Cargo Pants Classics', cat: 'calcas', tamanhos: ['P', 'M', 'G'], cor: 'Verde', foto: 'baw-calca.webp', ficticio: 'R$ 259,90' },
  { nome: 'Boné Fitted BAW Field', cat: 'bones', tamanhos: ['Único'], cor: 'Verde', foto: 'baw-bone.webp', ficticio: 'R$ 159,90' },
  { nome: 'Tênis Truck', cat: 'tenis', tamanhos: ['39', '40', '41', '42'], cor: 'Verde-escuro', foto: 'baw-tenis.webp', ficticio: 'R$ 399,90' }
].map(p => ({ preco: '', vendido: false, teste: true, ...p }));

// O que muda em cada peça da arara, na ordem de js/scene.js.
// nome = produto mostrado ao passar o mouse ou tocar na peça.
// area = x, y, largura e altura da estampa no tecido, em metros.
export const ARARA_BAW = [
  { nome: 'Explorer Cargo Pants Classics', cor: '#5f9e92', cos: '#b9e6df' },
  { nome: 'Camiseta BR Regular New Year', cor: '#f1f1f0', imagem: 'baw-estampa-newyear.webp', area: [-.150, -.265, .300, .139] },
  { nome: 'Moletom BAW R Colors', cor: '#3a3f58', imagem: 'baw-estampa-moletom.webp', area: [-.090, -.262, .180, .0304] },
  { nome: 'Camiseta BR Regular Bad Decisions', cor: '#2c2d32', imagem: 'baw-estampa-decisions.webp', area: [-.150, -.312, .300, .192] },
  { nome: 'Boné Fitted BAW Field', cor: '#078660', imagem: 'baw-estampa-bone.webp', area: [-.027, .024, .054, .061] }
];
