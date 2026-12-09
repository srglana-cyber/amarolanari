export interface RuaReferencia {
  nome: string;
  lat: number;
  lng: number;
}

/**
 * Logradouros extraídos diretamente de `arruamento_certo.geojson` (OpenStreetMap/QGIS).
 * Utilizados como auxílio de preenchimento e geocodificação local sem dependência externa.
 */
export const RUAS_AMARO_LANARI: RuaReferencia[] = [
  { nome: 'Avenida Brasília', lat: -19.527877, lng: -42.577106 },
  { nome: 'Avenida Doutor Rubens Siqueira Mala', lat: -19.531372, lng: -42.580166 },
  { nome: 'Rua Acre', lat: -19.522848, lng: -42.57967 },
  { nome: 'Rua Alagoas', lat: -19.53011, lng: -42.574461 },
  { nome: 'Rua Amapá', lat: -19.528831, lng: -42.576404 },
  { nome: 'Rua Amazonas', lat: -19.521566, lng: -42.579851 },
  { nome: 'Rua Aracaju', lat: -19.532001, lng: -42.571891 },
  { nome: 'Rua Bahia', lat: -19.532613, lng: -42.570657 },
  { nome: 'Rua Belém', lat: -19.520933, lng: -42.577236 },
  { nome: 'Rua Ceará', lat: -19.525343, lng: -42.57847 },
  { nome: 'Rua Curitiba', lat: -19.527637, lng: -42.574473 },
  { nome: 'Rua Espírito Santo', lat: -19.523464, lng: -42.579525 },
  { nome: 'Rua Florianópolis', lat: -19.524074, lng: -42.578485 },
  { nome: 'Rua Fortaleza', lat: -19.525988, lng: -42.578472 },
  { nome: 'Rua Goiânia', lat: -19.530338, lng: -42.5786 },
  { nome: 'Rua Goiás', lat: -19.523443, lng: -42.57651 },
  { nome: 'Rua João Pessoa', lat: -19.528181, lng: -42.57449 },
  { nome: 'Rua Maceió', lat: -19.530739, lng: -42.573185 },
  { nome: 'Rua Manaus', lat: -19.522189, lng: -42.579821 },
  { nome: 'Rua Maranhão', lat: -19.524074, lng: -42.578485 },
  { nome: 'Rua Minas Gerais', lat: -19.531348, lng: -42.579836 },
  { nome: 'Rua Natal', lat: -19.527892, lng: -42.578452 },
  { nome: 'Rua Pará', lat: -19.520308, lng: -42.577254 },
  { nome: 'Rua Paraíba', lat: -19.5275, lng: -42.574674 },
  { nome: 'Rua Paraná', lat: -19.531084, lng: -42.573171 },
  { nome: 'Rua Pernambuco', lat: -19.528831, lng: -42.576404 },
  { nome: 'Rua Piauí', lat: -19.526622, lng: -42.578761 },
  { nome: 'Rua Porto Alegre', lat: -19.531356, lng: -42.571903 },
  { nome: 'Rua Recife', lat: -19.529482, lng: -42.576384 },
  { nome: 'Rua Rio Branco', lat: -19.523439, lng: -42.577234 },
  { nome: 'Rua Rio de Janeiro', lat: -19.53117, lng: -42.579914 },
  { nome: 'Rua Rio Grande do Norte', lat: -19.527877, lng: -42.577106 },
  { nome: 'Rua Rio Grande do Sul', lat: -19.531344, lng: -42.570683 },
  { nome: 'Rua Salvador', lat: -19.533236, lng: -42.570664 },
  { nome: 'Rua Santa Catarina', lat: -19.523439, lng: -42.577234 },
  { nome: 'Rua São Luiz', lat: -19.524703, lng: -42.578466 },
  { nome: 'Rua São Paulo', lat: -19.525968, lng: -42.575976 },
  { nome: 'Rua Sergipe', lat: -19.531356, lng: -42.571903 },
  { nome: 'Rua Teresina', lat: -19.527232, lng: -42.577166 },
  { nome: 'Rua Vitória', lat: -19.527542, lng: -42.575715 },
  { nome: 'Travessa Florianópolis', lat: -19.527021, lng: -42.578676 },
  { nome: 'Travessa Sergipe', lat: -19.531356, lng: -42.571229 },
];
