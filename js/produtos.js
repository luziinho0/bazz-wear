// ===== EDITE AQUI: dados da loja e produtos =====

export const LOJA = {
  // Só números, com 55 e DDD. Ex.: '5531999999999'.
  // Enquanto estiver vazio, os botões de pedido abrem o Direct do Instagram.
  whatsapp: '',
  instagram: 'bazzoficiall',
  cidade: 'Conselheiro Lafaiete, MG'
};

// true mostra os modelos da BAW na arara e no catálogo, só para teste. Deixe false antes de publicar.
export const TESTE_BAW = true;

// true mostra o valor "ficticio" nas peças que ainda não têm preco. Deixe false antes de publicar.
export const PRECOS_FICTICIOS = true;

export const CATEGORIAS = [
  { id: 'camisetas', nome: 'Camisetas' },
  { id: 'moletons', nome: 'Moletons' },
  { id: 'calcas', nome: 'Calças' },
  { id: 'bones', nome: 'Bonés' },
  { id: 'tenis', nome: 'Tênis' }
];

// Nomes, tamanhos e cores vieram dos posts do Instagram (jan. a jun. de 2026).
// foto:    arquivo em assets/fotos/. As que começam com "3d-" são ilustrativas; troque pela foto real.
// preco:   ex.: 'R$ 199,90'. Vazio mostra "Preço sob consulta".
// ficticio: valor inventado, só para teste. O preco de verdade sempre vale mais que ele.
// vendido: true tira o botão de pedido e marca a peça.
export const PRODUTOS = [
  { nome: 'Moletom Hoodie Sun BAW x Smiley', cat: 'moletons', tamanhos: ['M'], cor: 'Preto', foto: '3d-moletom-preto.webp', preco: '', ficticio: 'R$ 279,90', vendido: false },
  { nome: 'Boné Dad Hat Street Racing', cat: 'bones', tamanhos: ['Único'], cor: 'Preto', foto: '3d-bone-preto.webp', preco: '', ficticio: 'R$ 129,90', vendido: false },
  { nome: 'Camiseta Oversized BAW Fresh', cat: 'camisetas', tamanhos: ['M'], cor: 'Preta', foto: '3d-camiseta-preta.webp', preco: '', ficticio: 'R$ 149,90', vendido: false },
  { nome: 'Camiseta Oversized BAW x Smiley', cat: 'camisetas', tamanhos: ['G'], cor: 'Preta', foto: '3d-camiseta-preta.webp', preco: '', ficticio: 'R$ 159,90', vendido: false },
  { nome: 'Camiseta Maxi BAW x Smiley', cat: 'camisetas', tamanhos: ['G'], cor: 'Preta', foto: '3d-camiseta-preta.webp', preco: '', ficticio: 'R$ 169,90', vendido: false },
  { nome: 'Camiseta Oversized Tribaw', cat: 'camisetas', tamanhos: ['M'], cor: 'Off-white', foto: '3d-camiseta-branca.webp', preco: '', ficticio: 'R$ 149,90', vendido: false },
  { nome: 'Tênis Puma Smash V2', cat: 'tenis', tamanhos: ['42'], cor: 'Vinho', foto: '', preco: '', ficticio: 'R$ 349,90', vendido: false },
  { nome: 'Camiseta Oversized Making History', cat: 'camisetas', tamanhos: ['M'], cor: 'Off-white', foto: '3d-camiseta-branca.webp', preco: '', ficticio: 'R$ 139,90', vendido: false },
  { nome: 'Camiseta Adidas Essentials Big Logo', cat: 'camisetas', tamanhos: ['G'], cor: 'Preta', foto: '3d-camiseta-preta.webp', preco: '', ficticio: 'R$ 119,90', vendido: false },
  { nome: 'Camiseta Adidas Essentials Big Logo', cat: 'camisetas', tamanhos: ['G'], cor: 'Bege', foto: '3d-camiseta-bege.webp', preco: '', ficticio: 'R$ 119,90', vendido: false },
  { nome: 'Camiseta Adidas Essentials Big Logo', cat: 'camisetas', tamanhos: ['G'], cor: 'Branca', foto: '3d-camiseta-branca.webp', preco: '', ficticio: 'R$ 119,90', vendido: false }
];
