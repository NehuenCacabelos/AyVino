/**
 * pairingsData.ts
 * Base de conocimiento técnico-enológica de AyVino.
 * Especificación de dominio estricta basada en Guía de Maridajes y Armonización de Vinos Argentinos.
 */

import malbecGrapeImg from '../assets/pairings/Malbec_grapes.jpg';
import cabernetFrancGrapeImg from '../assets/pairings/Cabernet_Franc.jpg';
import cabernetSauvignonGrapeImg from '../assets/pairings/Cabernet_Sauvignon.jpg';
import pinotNoirGrapeImg from '../assets/pairings/Pinot_Noir.jpg';
import torrontesGrapeImg from '../assets/pairings/Torrontes.JPG';
import chardonnayGrapeImg from '../assets/pairings/Chardonnay.jpg';
import bonardaGrapeImg from '../assets/pairings/Bonarda_Grape.jpg';
import syrahGrapeImg from '../assets/pairings/Sirah_Grapes.jpg';
import merlotGrapeImg from '../assets/pairings/Merlot.jpg';
import sauvignonBlancGrapeImg from '../assets/pairings/Sauvignon_Blanc.jpg';
import copaVinoRosadoImg from '../assets/pairings/copa-vino-rosado.jpg';
import copaVinoNaranjoImg from '../assets/pairings/copa-vino-naranjo.jpg';

// Fotografía editorial de platos gastronómicos (assets locales)
import asadoDeTiraFoodImg from '../assets/pairings/foods/asado-de-tira.jpg';
import bifeDeChorizoFoodImg from '../assets/pairings/foods/bife-de-chorizo.jpg';
import ojoDeBifeFoodImg from '../assets/pairings/foods/ojo-de-bife.jpg';
import mollejasAchurasFoodImg from '../assets/pairings/foods/mollejas-y-achuras.jpg';
import choripanFoodImg from '../assets/pairings/foods/choripan.jpg';
import corderoPatagonicoFoodImg from '../assets/pairings/foods/cordero-patagonico.jpg';
import bondiolaFoodImg from '../assets/pairings/foods/bondiola.jpg';
import locroFoodImg from '../assets/pairings/foods/locro.jpg';
import guisoLentejasFoodImg from '../assets/pairings/foods/guiso-lentejas.jpg';
import pucheroFoodImg from '../assets/pairings/foods/puchero.jpg';
import pastelDePapasFoodImg from '../assets/pairings/foods/pastel-de-papas.jpg';
import fideosConTucoFoodImg from '../assets/pairings/foods/fideos-con-tuco.jpg';
import pastaRellenaHongosFoodImg from '../assets/pairings/foods/pasta-rellena-hongos.jpg';
import risotoDeHongosFoodImg from '../assets/pairings/foods/risoto-de-hongos.jpg';
import truchaSalmonFoodImg from '../assets/pairings/foods/trucha-salmon.jpg';
import pescadoDeRiosFoodImg from '../assets/pairings/foods/pescado-de-rios.jpg';
import merluzaNegraFoodImg from '../assets/pairings/foods/merluza-negra.jpg';
import sushiFoodImg from '../assets/pairings/foods/sushi.jpg';
import arrozMariscosFoodImg from '../assets/pairings/foods/arroz-mariscos.jpg';
import empanadasCuchilloFoodImg from '../assets/pairings/foods/empanadas-cortada-cuchillo.jpg';
import milanesaFoodImg from '../assets/pairings/foods/milanesa.jpg';
import pizzaFoodImg from '../assets/pairings/foods/pizza.jpg';
import tablaQuesosFoodImg from '../assets/pairings/foods/tabla-quesos.jpg';

export const LOCAL_FOOD_IMAGES = {
  asadoTira: asadoDeTiraFoodImg,
  milanesaFrita: milanesaFoodImg,
  empanadas: empanadasCuchilloFoodImg,
  pastas: fideosConTucoFoodImg,
  trucha: truchaSalmonFoodImg,
  locro: locroFoodImg,
};

export type WineCategoryId = 'tinto' | 'blanco' | 'rosado' | 'naranjo';

export type FoodFamilyId =
  | 'fuegos'
  | 'ollas-y-guisos'
  | 'pastas'
  | 'rio-y-mar'
  | 'clasicos-urbanos'
  | 'quesos-charcuteria';

export interface WitnessBottle {
  label: string;
  winery: string;
  region: string;
  vintage?: string;
  catalogWineId?: number;
}

export interface PairingLink {
  id: string;           // ID destino ('bife-de-chorizo' o 'malbec')
  label: string;        // Texto visible
  styleAnchor?: string; // Ancla opcional de estilo ('inox', 'crianza', 'altura', 'tradicional')
}

export interface PairingClash {
  target: string;
  reason: string;
}

export interface FoodRecommendationStat {
  label: string;
  value: string;
}

export interface EnrichedFoodRecommendation {
  id: string;
  title: string;
  description: string;
  badge?: string;
  stats?: FoodRecommendationStat[];
  imageUrl?: string;
  matchPercentage?: string;
  styleAnchor?: string;
  isFeatured?: boolean;
}

export interface EnrichedChemicalClash {
  target: string;
  chemicalTitle: string;
  reason: string;
  suggestedWineId?: string;
  suggestedWineLabel?: string;
}

export interface ServiceTipMetadata {
  label: string;
  value: string;
}

export interface PairingMetric {
  label: string;
  percentage: number;
  variant?: 'amber' | 'wine' | 'zinc';
}

export interface WineStyleProfile {
  styleId: string;
  styleName: string;
  acidity: string;
  body: string;
  tannins?: string;
  servingTemperature: string;
  glassware: string;
  serviceTip: string;
  serviceTipTitle?: string;
  serviceMetadata?: ServiceTipMetadata;
  practicalTip?: string;
  rationaleQuestion?: string;
  affinitySummary?: string;
  chemicalRationale: string;
  pairingMetrics?: PairingMetric[];
  affinities: PairingLink[];
  contrasts: PairingLink[];
  clashes: PairingClash[];
  enrichedAffinities?: EnrichedFoodRecommendation[];
  enrichedContrasts?: EnrichedFoodRecommendation[];
  enrichedClashes?: EnrichedChemicalClash[];
  witnessBottles: WitnessBottle[];
}

export interface WineVarietyEntry {
  id: string;
  name: string;
  category: WineCategoryId;
  tagline: string;
  originNote?: string;
  /** Etiqueta breve estilo revista (ej: INSIGNIA AR, HERBAL & TENAZ) */
  shortTag?: string;
  /** URL de imagen del racimo o uva para la cabecera de la ficha */
  grapeImageUrl?: string;
  styles: WineStyleProfile[];
}

export interface DishPairingEntry {
  id: string;
  familyId: FoodFamilyId;
  name: string;
  tagline: string;
  /** URL de imagen del plato elaborado para la cabecera de la ficha */
  foodImageUrl?: string;
  servingTemperature: string;
  glassware: string;
  serviceTip: string;
  chemicalRationale: string;
  affinities: PairingLink[];
  contrasts: PairingLink[];
  clashes: PairingClash[];
  witnessBottles: WitnessBottle[];
}

export interface FoodFamilyInfo {
  id: FoodFamilyId;
  title: string;
  name: string;
  tagline: string;
  /** URL de imagen representativa de la categoría gastronómica */
  foodImageUrl?: string;
  servingTemperature: string;
  glassware: string;
  serviceTip: string;
  chemicalRationale: string;
  affinities: PairingLink[];
  contrasts: PairingLink[];
  clashes: PairingClash[];
  witnessBottles: WitnessBottle[];
}

export const MAIN_WINE_IDS: string[] = [
  'malbec',
  'cabernet-franc',
  'cabernet-sauvignon',
  'pinot-noir',
  'torrontes',
  'chardonnay',
  'bonarda',
];

export const FOOD_FAMILIES: FoodFamilyInfo[] = [
  {
    id: 'fuegos',
    title: 'Fuegos & Brasas',
    name: 'Fuegos & Brasas',
    tagline: 'Cortes vacunos a la parrilla, achuras doradas y embutidos clásicos al calor de las brasas.',
    foodImageUrl: asadoDeTiraFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos clásica de cáliz amplio',
    serviceTip: 'Servir los tintos a temperatura fresca de cava para fundir la grasa caliente sin saturar el paladar.',
    chemicalRationale:
      'Los cortes a la parrilla y su grasa sabrosa piden tintos con buen cuerpo y estructura (como Malbec, Cabernet Sauvignon o Syrah). Para mollejas, chinchulines y choripán van muy bien opciones frescas como naranjos o rosados.',
    affinities: [
      { id: 'malbec', label: 'Malbec Tradicional (Crianza)' },
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon' },
      { id: 'syrah', label: 'Syrah Cálido y Especiado' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Altura' },
      { id: 'naranjos', label: 'Vinos Naranjos Macerados' },
    ],
    clashes: [
      { target: 'Blancos jóvenes sin madera', reason: 'la grasa caliente y el humo superan el cuerpo ligero del vino' },
      { target: 'Espumantes dulces', reason: 'choque repulsivo de sacarosa con la grasa cárnica ahumada' },
    ],
    witnessBottles: [
      { winery: 'Cadus Wines', label: 'Single Vineyard Finca Las Torcazas Malbec', region: 'Luján de Cuyo', vintage: '2021', catalogWineId: 101 },
      { winery: 'Susana Balbo Wines', label: 'Signature Cabernet Sauvignon', region: 'Valle de Uco', vintage: '2021', catalogWineId: 105 },
      { winery: 'Dante Robino', label: "The President's Malbec", region: 'Perdriel, Luján de Cuyo', vintage: '2020', catalogWineId: 132 },
    ],
  },
  {
    id: 'ollas-y-guisos',
    title: 'Ollas & Guisados',
    name: 'Ollas & Guisados',
    tagline: 'Comidas de olla cocidas sin apuro, con fondos sabrosos, legumbres, carnes y verduras.',
    foodImageUrl: locroFoodImg,
    servingTemperature: '15 °C a 17 °C',
    glassware: 'Copa Burdeos o copa Tulipán amplia',
    serviceTip: 'Para guisos densos de maíz (locro), un blanco aromático frío contrasta el espesor; para lentejas, un blend de guarda.',
    chemicalRationale:
      'Los guisos con cuerpo y especias se llevan muy bien con blends maduros o tintos amables como el Malbec. Para platos más espesos de maíz o con un toque picante como el locro, un blanco aromático fresco o un rosado ayudan a limpiar la boca.',
    affinities: [
      { id: 'blends-de-guarda', label: 'Blend Gran Reserva de Guarda' },
      { id: 'malbec', label: 'Malbec Tradicional (Crianza)' },
    ],
    contrasts: [
      { id: 'torrontes', label: 'Torrontés Seco de Altura' },
      { id: 'bonarda', label: 'Bonarda Joven' },
    ],
    clashes: [
      { target: 'Blancos delicados neutros sin acidez', reason: 'anulados por la densidad del caldo' },
      { target: 'Tintos muy jóvenes y astringentes', reason: 'aspereza desagradable con legumbres y tubérculos' },
    ],
    witnessBottles: [
      { winery: 'Flechas de los Andes', label: 'Gran Corte', region: 'Valle de Uco', vintage: '2019', catalogWineId: 118 },
      { winery: 'Nido del Tigre', label: 'Blanco de Jardín Torrontés Centenario', region: 'Cafayate, Salta', vintage: '2023', catalogWineId: 120 },
    ],
  },
  {
    id: 'pastas',
    title: 'Pastas & Masas',
    name: 'Pastas & Masas',
    tagline: 'Pastas caseras con tuco, rellenos braseados, salsas cremosas y risottos con hongos.',
    foodImageUrl: fideosConTucoFoodImg,
    servingTemperature: '14 °C a 16 °C',
    glassware: 'Copa Burdeos mediana o Borgoña',
    serviceTip: 'Alinear la acidez del vino con la del tomate o la untuosidad láctica de la crema.',
    chemicalRationale:
      'Las salsas de tomate piden tintos jugosos y frescos como Bonarda o Cabernet Franc para no sentirse pesadas. Las pastas con crema u hongos funcionan muy bien con tintos suaves como Pinot Noir o un Chardonnay con paso por madera.',
    affinities: [
      { id: 'bonarda', label: 'Bonarda Joven y Frutal' },
      { id: 'pinot-noir', label: 'Pinot Noir Complejo' },
      { id: 'chardonnay', label: 'Chardonnay con Barrica', styleAnchor: 'crianza' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
      { id: 'merlot', label: 'Merlot Sedoso' },
    ],
    clashes: [
      { target: 'Blancos dulces', reason: 'efecto agridulce discordante con salsas saladas y tomate' },
      { target: 'Tintos hiper-tánicos con madera verde', reason: 'la acidez de la salsa magnifica la astringencia' },
    ],
    witnessBottles: [
      { winery: 'Altos Las Hormigas', label: 'Colonia Las Liebres Bonarda', region: 'Mendoza', vintage: '2022', catalogWineId: 109 },
      { winery: 'Domaine Nico', label: 'Le Paradis Pinot Noir', region: 'Gualtallary', vintage: '2020', catalogWineId: 112 },
    ],
  },
  {
    id: 'rio-y-mar',
    title: 'Río, Mar & Costas',
    name: 'Río, Mar & Costas',
    tagline: 'Trucha y salmón del sur, pescados de río a la parrilla, arroces marinos y cocina nikkei.',
    foodImageUrl: truchaSalmonFoodImg,
    servingTemperature: '8 °C a 12 °C',
    glassware: 'Copa Borgoña amplia o Tulipán de blancos',
    serviceTip: 'Servir en frapera; evitar totalmente tintos de alta graduación con taninos secantes.',
    chemicalRationale:
      'Con pescados y mariscos conviene elegir blancos con frescura (Sauvignon Blanc o Chardonnay), rosados secos o un tinto muy suave como Pinot Noir. Los tintos con taninos duros suelen dejar un gusto metálico poco agradable.',
    affinities: [
      { id: 'chardonnay', label: 'Chardonnay (Inox o Crianza)' },
      { id: 'rosados', label: 'Rosé Gastronómico' },
      { id: 'sauvignon-blanc', label: 'Sauvignon Blanc Mineral' },
    ],
    contrasts: [
      { id: 'pinot-noir', label: 'Pinot Noir Ligero' },
      { id: 'torrontes', label: 'Torrontés Seco de Altura' },
    ],
    clashes: [
      { target: 'Cabernet Sauvignon o Malbec concentrado', reason: 'choque violento de tanino y yodo que genera sabor a óxido metálico' },
      { target: 'Vinos con crianza pesada en roble nuevo', reason: 'tapan por completo la delicadeza del pescado' },
    ],
    witnessBottles: [
      { winery: 'Terrazas de los Andes', label: 'Grand Chardonnay', region: 'Valle de Uco', vintage: '2021', catalogWineId: 125 },
      { winery: 'Bodega Renacer', label: 'Punto Final Orgánico Rosé Malbec', region: 'Luján de Cuyo', vintage: '2023', catalogWineId: 127 },
      { winery: 'Rosell Boher', label: 'Antonieta Pinot Noir Rosé', region: 'Valle de Uco', vintage: '2022', catalogWineId: 128 },
    ],
  },
  {
    id: 'clasicos-urbanos',
    title: 'Clásicos Urbanos',
    name: 'Clásicos Urbanos',
    tagline: 'Empanadas de carne a cuchillo, milanesas fritas crocantes y pizza al molde.',
    foodImageUrl: empanadasCuchilloFoodImg,
    servingTemperature: '13 °C a 15 °C',
    glassware: 'Copa Tulipán amplia o Burdeos fresca',
    serviceTip: 'Tintos fluidos y bebibles servidos ligeramente frescos (14 °C).',
    chemicalRationale:
      'Son comidas cotidianas con frituras suaves, masa horneada o queso derretido. Funcionan mejor con tintos frutales, frescos y fáciles de tomar (Bonarda o Malbec joven), o con blancos cítricos que limpien el paladar.',
    affinities: [
      { id: 'malbec', label: 'Malbec Joven o Tradicional' },
      { id: 'bonarda', label: 'Bonarda Frutal' },
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon' },
    ],
    contrasts: [
      { id: 'torrontes', label: 'Torrontés Seco de Altura' },
      { id: 'sauvignon-blanc', label: 'Sauvignon Blanc Mineral' },
    ],
    clashes: [
      { target: 'Tintos pesados con crianza extrema en madera', reason: 'secan el rebozado crocante y compiten con la masa' },
      { target: 'Vinos dulces de postre', reason: 'incompatibilidad digestiva con frituras y queso caliente' },
    ],
    witnessBottles: [
      { winery: 'Conclave Wines', label: 'Conclave Nocturno Malbec', region: 'Mendoza', vintage: '2022', catalogWineId: 135 },
      { winery: 'Altos Las Hormigas', label: 'Terroir Orgánico Malbec', region: 'Luján de Cuyo', vintage: '2021', catalogWineId: 104 },
    ],
  },
  {
    id: 'quesos-charcuteria',
    title: 'Quesos & Charcutería',
    name: 'Quesos & Charcutería',
    tagline: 'Picadas de quesos estacionados, fiambres curados y mesas pensadas para la sobremesa.',
    foodImageUrl: tablaQuesosFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos Gran Reserva',
    serviceTip: 'Decantar vinos con más de 10 años de estiba en botella.',
    chemicalRationale:
      'Los quesos duros y salados suavizan la fuerza de los tintos con crianza (Blends de Guarda o Cabernet Franc) y acompañan muy bien la textura firme de un buen vino naranjo.',
    affinities: [
      { id: 'blends-de-guarda', label: 'Blend Gran Reserva de Guarda' },
      { id: 'naranjos', label: 'Vinos Naranjos Macerados' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
    ],
    clashes: [
      { target: 'Tintos jóvenes muy livianos', reason: 'la salinidad del queso curado anula la fruta ligera' },
      { target: 'Blancos excesivamente cítricos', reason: 'reacción ácida desagradable con la sal' },
    ],
    witnessBottles: [
      { winery: 'Bodegas López', label: 'Montchenot Gran Reserva 15 Años', region: 'Maipú, Mendoza', vintage: '2008', catalogWineId: 119 },
    ],
  },
];

export const FOOD_FAMILIES_MAP: Record<string, FoodFamilyInfo> = FOOD_FAMILIES.reduce(
  (acc, fam) => {
    acc[fam.id] = fam;
    return acc;
  },
  {} as Record<string, FoodFamilyInfo>
);


/**
 * 13 Varietales y Estilos Insignia Argentinos
 */
export const WINE_VARIETIES: Record<string, WineVarietyEntry> = {
  malbec: {
    id: 'malbec',
    name: 'Malbec',
    category: 'tinto',
    shortTag: 'INSIGNIA AR',
    tagline: 'Cepa emblema de Argentina; desde perfiles golosos y aterciopelados con notas a ciruela pasa y vainilla, hasta expresiones minerales, austeras y filosas de extrema altura sobre lechos calcáreos.',
    originNote: 'Primera Zona (Luján de Cuyo / Maipú) y Valle de Uco (Gualtallary, Paraje Altamira).',
    grapeImageUrl: malbecGrapeImg,
    styles: [
      {
        styleId: 'tradicional',
        styleName: 'Perfil Tradicional (Primera Zona / Crianza)',
        acidity: 'Media y redonda',
        body: 'Pleno, carnoso y envolvente',
        tannins: 'Dulces, pulposos y maduros',
        servingTemperature: '16 °C a 18 °C',
        glassware: 'Copa Burdeos clásica de cáliz amplio',
        serviceTip: 'Decantar 30 minutos para despertar los aromas a madera y fruta madura.',
        serviceTipTitle: 'Oxigenación y Temperatura Óptima',
        serviceMetadata: { label: 'APERTURA EN COPA', value: '30 MIN' },
        practicalTip: '¿Sin decantador? Descorchá la botella 45 minutos antes y serví media copa: al bajar el nivel por debajo del cuello, entra mucho más aire y el vino se abre solo.',
        rationaleQuestion: '¿Por qué el Malbec clásico es el rey indiscutido de las brasas argentinas?',
        chemicalRationale:
          'Brilla junto a cortes vacunos a la parrilla, empanadas de carne a cuchillo, milanesas y pastas con estofado. Su fruta madura y paso amable abrazan la grasa y los jugos de la cocción por afinidad, limpiando el paladar para que cada bocado se sienta más tierno.',
        pairingMetrics: [
          { label: 'CORTE DE GRASA', percentage: 96, variant: 'amber' },
          { label: 'SUAVE AL PALADAR', percentage: 92, variant: 'wine' },
          { label: 'TOQUE A MADERA', percentage: 85, variant: 'zinc' },
        ],
        affinities: [
          { id: 'asado-tira', label: 'Asado' },
          { id: 'bife-de-chorizo', label: 'Bife de chorizo' },
          { id: 'fideos-tuco-estofado', label: 'Fideos con tuco y estofado' },
        ],
        enrichedAffinities: [
          {
            id: 'asado-tira',
            title: 'Asado',
            badge: 'MARIDAJE PERFECTO',
            description:
              'Tira de asado dorada a buen fuego sobre brasas firmes, con costra crocante por fuera y carne jugosa junto al hueso. Su grasa y sabor tostado acompañan muy bien la fruta madura y el roble del Malbec.',
            imageUrl: LOCAL_FOOD_IMAGES.asadoTira,
            isFeatured: true,
          },
          {
            id: 'bife-de-chorizo',
            title: 'Bife de chorizo con chimichurri suave',
            description:
              'Corte tierno y jugoso a la parrilla que acompaña las notas a ciruela fresca y suaviza la boca sin pesadez.',
            matchPercentage: 'Afinidad 94%',
          },
          {
            id: 'fideos-tuco-estofado',
            title: 'Fideos caseros con tuco y estofado de ternera',
            description:
              'Salsa casera de tomate maduro y carne braseada cocida a fuego suave que se integra con la estructura amable del Malbec.',
            matchPercentage: 'Afinidad 90%',
          },
        ],
        contrasts: [
          { id: 'milanesa-frita', label: 'Milanesa frita tradicional' },
          { id: 'empanadas-carne-cuchillo', label: 'Empanadas de carne a cuchillo' },
        ],
        enrichedContrasts: [
          {
            id: 'milanesa-frita',
            title: 'Milanesa frita tradicional',
            badge: 'LIMPIEZA DE PALADAR',
            description:
              'El empanado crocante y dorado aporta sabor y untuosidad; la frescura del Malbec limpia el paladar en cada bocado.',
            imageUrl: LOCAL_FOOD_IMAGES.milanesaFrita,
            isFeatured: true,
          },
          {
            id: 'empanadas-carne-cuchillo',
            title: 'Empanadas mendocinas de carne a cuchillo',
            description:
              'Masa al horno de barro con comino, pimentón dulce y cebolla confitada. El jugo interno dialoga con la fruta roja del varietal.',
            matchPercentage: 'Balance 95%',
          },
          {
            id: 'tabla-quesos-duros',
            title: 'Queso Reggianito madurado & frutos secos',
            description:
              'Los cristales de tirosina y la pasta dura realzan las notas de cuero y cacao del Malbec con crianza prolongada.',
            matchPercentage: 'Salinidad 91%',
          },
        ],
        clashes: [
          { target: 'Sushi y rolls crudos', reason: 'reacción férrica de taninos con el yodo que genera sabor metálico amargo' },
          { target: 'Ceviches cítricos', reason: 'el ácido ascórbico y acético anula la fruta y exacerba la astringencia' },
          { target: 'Comidas con picante extremo', reason: 'el alcohol amplifica la capsaicina generando sensación de ardor incontrolable' },
        ],
        enrichedClashes: [
          {
            target: 'Sushi & Pescados Crudos',
            chemicalTitle: 'Sabor metálico',
            reason:
              'Los tintos con cuerpo chocan con la grasa suave del pescado crudo y suelen dejar un gusto metálico y amargo en la boca.',
            suggestedWineId: 'pinot-noir',
            suggestedWineLabel: 'Pinot Noir o Torrontés',
          },
          {
            target: 'Ceviches cítricos y vinagretas punzantes',
            chemicalTitle: 'Se apaga la fruta',
            reason:
              'Mucho limón o vinagre tapa las notas frutales del Malbec y hace que el vino se sienta seco y áspero al tomarlo.',
            suggestedWineId: 'sauvignon-blanc',
            suggestedWineLabel: 'Sauvignon Blanc de altura',
          },
          {
            target: 'Currys picantes y chiles habaneros',
            chemicalTitle: 'Aumenta el picor',
            reason:
              'El alcohol de un tinto intenso potencia el picante de la comida y vuelve la sensación en boca demasiado fuerte.',
            suggestedWineId: 'torrontes',
            suggestedWineLabel: 'Torrontés Dulce Natural',
          },
        ],
        witnessBottles: [
          { winery: 'Cadus Wines', label: 'Single Vineyard Finca Las Torcazas Malbec', region: 'Luján de Cuyo, Mendoza', vintage: '2021', catalogWineId: 101 },
          { winery: 'Bodega Monteviejo', label: 'Lindaflor Malbec', region: 'Valle de Uco, Mendoza', vintage: '2020', catalogWineId: 102 },
        ],
      },
      {
        styleId: 'altura',
        styleName: 'Perfil de Altura (Valle de Uco / Suelo Calcáreo)',
        acidity: 'Vibrante, tensa y filosa',
        body: 'Medio-Pleno con trago vertical',
        tannins: 'Calcáreos, finos y con textura de tiza',
        servingTemperature: '15 °C a 17 °C',
        glassware: 'Copa Borgoña o Burdeos de boca afinada',
        serviceTip: 'Servir fresco (15 °C) para resaltar su frescura viva y notas herbales.',
        serviceTipTitle: 'Tensión Calcárea y Servicio',
        serviceMetadata: { label: 'TEMPERATURA ÓPTIMA', value: '15 °C' },
        practicalTip: 'En días cálidos, dale 15 a 20 minutos en la puerta de la heladera antes de servir (unos 15 °C). Ese toque fresco despierta su textura mineral y suaviza el alcohol.',
        rationaleQuestion: '¿Qué platos pide un Malbec de altura frente al perfil tradicional?',
        chemicalRationale:
          'Ideal para ojo de bife a la leña, carnes magras selladas, mollejas doradas y pizzas al molde con muzzarella. Aporta un contraste fresco que corta de inmediato la grasa y el queso fundido, dejando la boca limpia y vibrante entre bocados.',
        pairingMetrics: [
          { label: 'CORTE DE GRASA', percentage: 90, variant: 'amber' },
          { label: 'FRESCURA VIBRANTE', percentage: 95, variant: 'zinc' },
          { label: 'SUAVE AL PALADAR', percentage: 88, variant: 'wine' },
        ],
        affinities: [
          { id: 'ojo-de-bife', label: 'Ojo de bife a la leña' },
        ],
        contrasts: [
          { id: 'pizza-al-molde', label: 'Pizza al molde de muzzarella' },
          { id: 'achuras', label: 'Mollejas y achuras crocantes' },
        ],
        clashes: [
          { target: 'Pescados blancos hervidos', reason: 'la textura de tiza y la acidez tapan la delicadeza del pescado magro' },
          { target: 'Postres dulces', reason: 'el contraste con azúcar genera sensación amarga e híper-astringente' },
        ],
        witnessBottles: [
          { winery: 'Zorzal Wines', label: 'Espontáneo Suelo Grava Gualtallary Malbec', region: 'Gualtallary, Valle de Uco', vintage: '2022', catalogWineId: 103 },
          { winery: 'Altos Las Hormigas', label: 'Terroir Orgánico Malbec', region: 'Luján de Cuyo, Mendoza', vintage: '2021', catalogWineId: 104 },
        ],
      },
    ],
  },

  'cabernet-sauvignon': {
    id: 'cabernet-sauvignon',
    name: 'Cabernet Sauv.',
    category: 'tinto',
    shortTag: 'ESTRUCTURA',
    tagline: 'Estructura arquitectónica, pirazinas nobles, cassis y una columna vertebral tánica imbatible.',
    originNote: 'San Carlos, Tupungato y terruños tradicionales de San Rafael.',
    grapeImageUrl: cabernetSauvignonGrapeImg,
    styles: [
      {
        styleId: 'reserva',
        styleName: 'Reserva Estructurado',
        acidity: 'Media-alta y firme',
        body: 'Robusto y estructurado',
        tannins: 'Firmes, densos y secantes',
        servingTemperature: '16 °C a 18 °C',
        glassware: 'Copa Burdeos clásica',
        serviceTip: 'Decantar 40 minutos para redondear su fuerza y abrir aromas de frutos negros.',
        serviceTipTitle: 'Decantación y Apertura de Capas',
        serviceMetadata: { label: 'APERTURA EN DECANTER', value: '40 MIN' },
        practicalTip: 'Si no tenés decanter, trasvasalo despacio a una jarra de vidrio limpia 30 minutos antes. El contacto con el aire doma sus taninos firmes y despierta aromas a frutos negros.',
        rationaleQuestion: '¿Por qué el Cabernet Reserva es el aliado natural de las carnes más intensas?',
        chemicalRationale:
          'Pide platos de carácter marcado como asado de tira, cordero braseado, pastel de papas y carnes rojas con buena infiltración grasa. Sus notas de pimiento y especias dialogan por afinidad con las brasas, mientras el contacto con proteínas y grasas suaviza el paso por boca.',
        pairingMetrics: [
          { label: 'PRESENCIA Y CUERPO', percentage: 98, variant: 'wine' },
          { label: 'IDEAL PARA CARNES', percentage: 94, variant: 'amber' },
          { label: 'NOTAS AHUMADAS', percentage: 85, variant: 'zinc' },
        ],
        affinities: [
          { id: 'asado-tira', label: 'Asado' },
          { id: 'cordero-patagonico', label: 'Cordero patagónico' },
          { id: 'pastel-de-papas', label: 'Pastel de papas tradicional' },
        ],
        enrichedAffinities: [
          {
            id: 'asado-tira',
            title: 'Asado',
            badge: 'MARIDAJE PERFECTO',
            description:
              'Cortes con buena grasa y dorado firme a las brasas que suavizan los taninos intensos del Cabernet Sauvignon y realzan sus notas a frutos negros y pimienta.',
            imageUrl: LOCAL_FOOD_IMAGES.asadoTira,
            isFeatured: true,
          },
          {
            id: 'cordero-patagonico',
            title: 'Cordero patagónico al asador',
            description:
              'Carne sabrosa y aromática cocida al asador que encuentra equilibrio en la estructura firme del Cabernet.',
            matchPercentage: 'Afinidad 93%',
          },
          {
            id: 'pastel-de-papas',
            title: 'Pastel de papas tradicional',
            description:
              'Picadillo de carne especiada y puré cremoso que amortiguan el carácter seco y especiado del vino.',
            matchPercentage: 'Afinidad 89%',
          },
        ],
        contrasts: [
          { id: 'empanadas-carne-cuchillo', label: 'Empanadas de carne a cuchillo' },
        ],
        clashes: [
          { target: 'Mariscos crudos y ostras', reason: 'los taninos condensados generan sabor a óxido ferroso' },
          { target: 'Quesos frescos sin madurar', reason: 'la caseína sin curar no resiste la potencia tánica' },
        ],
        witnessBottles: [
          { winery: 'Susana Balbo Wines', label: 'Signature Cabernet Sauvignon', region: 'Valle de Uco, Mendoza', vintage: '2021', catalogWineId: 105 },
          { winery: 'Bodega Simonassi', label: 'Colección San Rafael Cabernet Sauvignon', region: 'San Rafael, Mendoza', vintage: '2020', catalogWineId: 106 },
        ],
      },
    ],
  },

  'cabernet-franc': {
    id: 'cabernet-franc',
    name: 'Cabernet Franc',
    category: 'tinto',
    shortTag: 'HERBAL & TENAZ',
    tagline: 'Elegancia herbal, notas de grafito, pimienta rosa y una acidez gastronómica eléctrica.',
    originNote: 'Gualtallary, Paraje Altamira y San Patricio del Chañar.',
    grapeImageUrl: cabernetFrancGrapeImg,
    styles: [
      {
        styleId: 'terroir',
        styleName: 'Expresión de Terruño',
        acidity: 'Alta y jugosa',
        body: 'Medio a pleno',
        tannins: 'Finos, granulosos y lineales',
        servingTemperature: '15 °C a 17 °C',
        glassware: 'Copa Burdeos estilizada',
        serviceTip: 'Servir a 16 °C para conservar sus notas herbales y frescura natural.',
        serviceTipTitle: 'Preservación de Hierbas y Frescura',
        serviceMetadata: { label: 'TEMPERATURA DE SERVICIO', value: '16 °C' },
        practicalTip: 'Evitá beberlo a temperatura ambiente si hace calor. 15 minutos en la puerta de la heladera resaltan sus aromas herbales y pimienta sin perder cuerpo.',
        rationaleQuestion: '¿Por qué el Cabernet Franc potencia salsas con tomate y vegetales asados?',
        chemicalRationale:
          'Funciona de maravilla con pastas con tuco casero, vegetales grillados, pimientos asados, bife de chorizo y quesos duros. Su perfil herbal acompaña por afinidad las cocciones a la chapa o al horno, aportando un frescor que equilibra la intensidad del tomate y realza cada ingrediente.',
        pairingMetrics: [
          { label: 'FRESCURA NATURAL', percentage: 94, variant: 'amber' },
          { label: 'TOQUE A PIMIENTO ASADO', percentage: 91, variant: 'zinc' },
          { label: 'PASO ELEGANTE', percentage: 87, variant: 'wine' },
        ],
        affinities: [
          { id: 'fideos-tuco-estofado', label: 'Fideos con tuco y estofado' },
          { id: 'bife-de-chorizo', label: 'Bife de chorizo' },
        ],
        contrasts: [
          { id: 'tabla-quesos-duros', label: 'Tabla de quesos duros estacionados' },
          { id: 'pizza-al-molde', label: 'Pizza al molde de muzzarella' },
        ],
        clashes: [
          { target: 'Pescados con crema pesada', reason: 'las pirazinas y la acidez herbal colisionan con la grasa láctica' },
          { target: 'Platos agridulces intensos', reason: 'la fructosa desequilibra su acidez tensa' },
        ],
        witnessBottles: [
          { winery: 'Aleanna (El Enemigo)', label: 'El Enemigo Cabernet Franc', region: 'Gualtallary, Mendoza', vintage: '2021', catalogWineId: 107 },
          { winery: 'Finca Decero', label: 'Mini Ediciones Cabernet Franc', region: 'Agrelo, Luján de Cuyo', vintage: '2020', catalogWineId: 108 },
        ],
      },
    ],
  },

  bonarda: {
    id: 'bonarda',
    name: 'Bonarda',
    category: 'tinto',
    shortTag: 'FRUTA JUGOSA',
    tagline: 'La gran revelación de fruta roja jugosa (frutilla, cereza silvestre), taninos dóciles y trago ágil.',
    originNote: 'Zona Este de Mendoza (Rivadavia, San Martín) y Valle de Calingasta.',
    grapeImageUrl: bonardaGrapeImg,
    styles: [
      {
        styleId: 'fresco',
        styleName: 'Trago Jugoso y Frutal',
        acidity: 'Media-alta, fresca y amable',
        body: 'Medio y fluido',
        tannins: 'Dóciles, redondos y pulposos',
        servingTemperature: '13 °C a 15 °C',
        glassware: 'Copa Borgoña o Tulipán amplia',
        serviceTip: 'Darle 20 minutos de heladera antes de servir para acentuar la frescura de la fruta.',
        serviceTipTitle: 'Golpe de Frío y Fruta Viva',
        serviceMetadata: { label: 'TIEMPO EN HELADERA', value: '20 MIN' },
        practicalTip: 'El gran secreto de la Bonarda es tomarla fresca. 20 a 25 minutos de heladera previa hacen que la fruta roja estalle en la boca y el trago sea súper ágil.',
        rationaleQuestion: '¿Por qué la Bonarda brilla con pastas cotidianas, pizzas y minutas?',
        chemicalRationale:
          'Es la compañera ideal para pizza al molde, fideos con fileto o tuco, milanesas fritas, carnes blancas y picadas de campo. Su expresión frutal directa armoniza por afinidad con el tomate y refresca la crocancia de las frituras sin competir ni cansar el paladar.',
        pairingMetrics: [
          { label: 'TRAGO FÁCIL Y AMABLE', percentage: 96, variant: 'amber' },
          { label: 'FRUTA FRESCA', percentage: 90, variant: 'zinc' },
          { label: 'CERO ASPEREZA', percentage: 86, variant: 'wine' },
        ],
        affinities: [
          { id: 'fideos-tuco-estofado', label: 'Fideos con tuco y estofado' },
          { id: 'pizza-al-molde', label: 'Pizza al molde de muzzarella' },
        ],
        contrasts: [
          { id: 'milanesa-frita', label: 'Milanesa frita tradicional' },
        ],
        clashes: [
          { target: 'Cortes con grasa dura hiper-cocidos', reason: 'carece de tanino suficiente para precipitar la albúmina densa' },
          { target: 'Platos con anchoas saladas puras', reason: 'genera regusto metálico por incompatibilidad iónica' },
        ],
        witnessBottles: [
          { winery: 'Altos Las Hormigas', label: 'Colonia Las Liebres Bonarda Clásica', region: 'Mendoza', vintage: '2022', catalogWineId: 109 },
          { winery: 'Zuccardi Valle de Uco', label: 'Emma Zuccardi Bonarda', region: 'Altamira, San Carlos', vintage: '2021', catalogWineId: 110 },
        ],
      },
    ],
  },

  'pinot-noir': {
    id: 'pinot-noir',
    name: 'Pinot Noir',
    category: 'tinto',
    shortTag: 'PATAGONIA',
    tagline: 'Textura de terciopelo, acidez tensa, frutas rojas del bosque y notas terrosas de sotobosque.',
    originNote: 'Patagonia (Río Negro, Neuquén, Chubut) y zonas extremas de Uco (Gualtallary).',
    grapeImageUrl: pinotNoirGrapeImg,
    styles: [
      {
        styleId: 'patagonico',
        styleName: 'Elegancia de Clima Frío',
        acidity: 'Tensa, vibrante y mineral',
        body: 'Ligero a medio, con gran fluidez',
        tannins: 'Delicados, sedosos y pulidos',
        servingTemperature: '13 °C a 15 °C',
        glassware: 'Copa Borgoña de cáliz ancho (para oxigenar ésteres delicados)',
        serviceTip: 'Servir fresco a 14 °C; nunca dejarlo calentar para cuidar su sutileza.',
        serviceTipTitle: 'Frescura Delicada y Temperatura Constante',
        serviceMetadata: { label: 'TEMPERATURA CONSTANTE', value: '14 °C' },
        practicalTip: 'Temperatura fresca constante (14 °C). Si está a temperatura ambiente, dale 30 minutos de heladera. Si se enfría de más, entibiá el cáliz de la copa con las palmas de las manos.',
        rationaleQuestion: '¿Por qué el Pinot Noir se luce con pescados grasos, hongos y carnes tiernas?',
        chemicalRationale:
          'Acompaña con maestría salmón rosado, trucha patagónica, risottos de hongos, pastas rellenas, aves y cordero tierno. Por afinidad terrosa realza setas y cocciones delicadas, mientras su frescura equilibra por contraste la untuosidad de pescados grasos sin tapar jamás el plato.',
        pairingMetrics: [
          { label: 'EQUILIBRIO DE GRASA', percentage: 93, variant: 'amber' },
          { label: 'TEXTURA SEDOSA', percentage: 95, variant: 'wine' },
          { label: 'AROMAS DE BOSQUE', percentage: 89, variant: 'zinc' },
        ],
        affinities: [
          { id: 'salmon-trucha-patagonica', label: 'Salmón rosado y trucha patagónica' },
          { id: 'risotto-hongos', label: 'Risotto de hongos y setas silvestres' },
          { id: 'pastas-rellenas-cordero-hongos', label: 'Pastas rellenas con hongos y cordero' },
          { id: 'cordero-patagonico', label: 'Cordero patagónico' },
        ],
        contrasts: [
          { id: 'pescado-rio-parrilla', label: 'Pescado de río a la parrilla' },
        ],
        clashes: [
          { target: 'Asado con mucha grasa y sabor intenso a humo', reason: 'tapa por completo la fruta sutil del Pinot Noir' },
          { target: 'Curry picante o chiles', reason: 'anula la fruta sutil y provoca ardor desmedido' },
        ],
        witnessBottles: [
          { winery: 'Familia Schroeder', label: 'Saurus Barrel Fermented Pinot Noir', region: 'San Patricio del Chañar, Neuquén', vintage: '2021', catalogWineId: 111 },
          { winery: 'Domaine Nico', label: 'Le Paradis Pinot Noir', region: 'Gualtallary, Tupungato', vintage: '2020', catalogWineId: 112 },
          { winery: 'Puramun (José Galante)', label: 'Puramun Reserva Pinot Noir', region: 'Valle de Uco, Mendoza', vintage: '2022', catalogWineId: 113 },
        ],
      },
    ],
  },

  syrah: {
    id: 'syrah',
    name: 'Syrah',
    category: 'tinto',
    shortTag: 'ESPECIADO',
    tagline: 'Pimienta negra recién molida, aceitunas negras, notas cárnicas y taninos envolventes.',
    originNote: 'Valles de San Juan (Tulum, Pedernal) y este mendocino.',
    grapeImageUrl: syrahGrapeImg,
    styles: [
      {
        styleId: 'especiado',
        styleName: 'Cálido y Especiado',
        acidity: 'Media a equilibrada',
        body: 'Pleno, cálido y untuoso',
        tannins: 'Envolventes y corpulentos',
        servingTemperature: '16 °C a 18 °C',
        glassware: 'Copa Burdeos amplia',
        serviceTip: 'Servir a 17 °C para disfrutar su perfil especiado en armonía con la comida.',
        serviceTipTitle: 'Atemperado y Notas Especiadas',
        serviceMetadata: { label: 'TEMPERATURA DE SERVICIO', value: '17 °C' },
        practicalTip: 'Descorchalo apenas prendas el fuego o prepares la tabla. Si la noche está calurosa, 10 minutos de heladera bastan para atemperarlo a 17 °C sin matar sus aromas a pimienta.',
        rationaleQuestion: '¿Por qué el Syrah es ideal para achuras, embutidos y carnes sazonadas?',
        chemicalRationale:
          'Se luce frente a mollejas crocantes, choripán, bondiola de cerdo, carnes de caza y preparaciones con pimienta o hierbas intensas. Su carácter especiado y ahumado conecta por afinidad con la parrilla y los condimentos, envolviendo la grasa del embutido para un final sabroso.',
        pairingMetrics: [
          { label: 'TOQUE A PIMIENTA', percentage: 97, variant: 'zinc' },
          { label: 'CUERPO Y CALIDEZ', percentage: 92, variant: 'wine' },
          { label: 'EQUILIBRIO DE GRASA', percentage: 89, variant: 'amber' },
        ],
        affinities: [
          { id: 'achuras', label: 'Mollejas y achuras crocantes' },
          { id: 'choripan', label: 'Choripán tradicional' },
        ],
        contrasts: [
          { id: 'bondiola-cerdo', label: 'Bondiola y cortes de cerdo' },
        ],
        clashes: [
          { target: 'Pescados blancos hervidos', reason: 'la corpulencia del vino aniquila la carne blanca' },
          { target: 'Postres lácteos con crema pastelera', reason: 'la astringencia especiada genera sabor rancio' },
        ],
        witnessBottles: [
          { winery: 'Finca Las Moras', label: 'Mora Negra Syrah-Bonarda', region: 'Valle de Pedernal, San Juan', vintage: '2019', catalogWineId: 114 },
          { winery: 'Bodega Trapiche', label: 'Iscay Syrah-Viognier', region: 'Gualtallary, Mendoza', vintage: '2018', catalogWineId: 115 },
        ],
      },
    ],
  },

  merlot: {
    id: 'merlot',
    name: 'Merlot',
    category: 'tinto',
    shortTag: 'SEDOSO',
    tagline: 'Textura sedosa, taninos dulces, fruta roja madura y notas balsámicas de bosque.',
    originNote: 'Alto Valle de Río Negro, Valle de Uco y Luján de Cuyo.',
    grapeImageUrl: merlotGrapeImg,
    styles: [
      {
        styleId: 'sedoso',
        styleName: 'Equilibrio y Untuosidad',
        acidity: 'Media-alta integrada',
        body: 'Medio a pleno',
        tannins: 'Sedosos, dulces y aterciopelados',
        servingTemperature: '15 °C a 17 °C',
        glassware: 'Copa Burdeos clásica',
        serviceTip: 'Servir a 16 °C para realzar su textura redonda y notas de fruta madura.',
        serviceTipTitle: 'Servicio y Textura Aterciopelada',
        serviceMetadata: { label: 'TEMPERATURA ÓPTIMA', value: '16 °C' },
        practicalTip: 'Con abrirlo 20 minutos antes de comer alcanza para que respire. Si el ambiente supera los 22 °C, un toque de 15 minutos en la heladera mantiene su textura aterciopelada.',
        rationaleQuestion: '¿Por qué el Merlot complementa tan bien cortes de cerdo, cremas y hongos?',
        chemicalRationale:
          'Resulta infalible con bondiola a la parrilla, pastas con salsas cremosas, risottos de hongos y pescados nobles como la merluza negra. Envuelve la untuosidad de cremas y grasas suaves por afinidad, logrando un paso armónico y reconfortante que no invade el plato.',
        pairingMetrics: [
          { label: 'TACTO ATERCIOPELADO', percentage: 95, variant: 'wine' },
          { label: 'SUAVIZA CREMAS Y GRASAS', percentage: 91, variant: 'amber' },
          { label: 'NOTAS A HONGOS Y TIERRA', percentage: 88, variant: 'zinc' },
        ],
        affinities: [
          { id: 'bondiola-cerdo', label: 'Bondiola y cortes de cerdo' },
          { id: 'pastas-rellenas-cordero-hongos', label: 'Pastas rellenas con hongos' },
          { id: 'merluza-negra', label: 'Merluza negra patagónica' },
        ],
        contrasts: [
          { id: 'risotto-hongos', label: 'Risotto de hongos y vegetales' },
        ],
        clashes: [
          { target: 'Ceviches con limón crudo', reason: 'la acidez cítrica descompone la textura sedosa del vino' },
          { target: 'Quesos hipermaduros picantes', reason: 'tapan las sutilezas balsámicas del varietal' },
        ],
        witnessBottles: [
          { winery: 'Finca La Anita', label: 'Anita by Finca La Anita Merlot', region: 'Agrelo, Luján de Cuyo', vintage: '2020', catalogWineId: 116 },
          { winery: 'Bodega Otronia', label: '45 Rugientes Merlot Extremo', region: 'Sarmiento, Chubut', vintage: '2021', catalogWineId: 117 },
        ],
      },
    ],
  },

  'blends-de-guarda': {
    id: 'blends-de-guarda',
    name: 'Blends de Guarda',
    category: 'tinto',
    shortTag: 'GRAN RESERVA',
    tagline: 'Complejidad terciaria: notas de cuero noble, tabaco rubio, cedro y cacao en una arquitectura magistral.',
    originNote: 'Valles tradicionales de Mendoza y Calchaquíes.',
    grapeImageUrl: cabernetSauvignonGrapeImg,
    styles: [
      {
        styleId: 'gran-reserva',
        styleName: 'Gran Reserva Evolucionado',
        acidity: 'Sostenida y equilibrada',
        body: 'Voluminoso, amplio y profundo',
        tannins: 'Polimerizados, nobles y de larga persistencia',
        servingTemperature: '16 °C a 18 °C',
        glassware: 'Copa Burdeos Gran Reserva',
        serviceTip: 'Decantar 45 a 60 minutos previos; imprescindible servir a 17 °C para desplegar toda su elegancia.',
        serviceTipTitle: 'Decantación Prolongada y Oxigenación',
        serviceMetadata: { label: 'TIEMPO EN DECANTER', value: '50 MIN' },
        practicalTip: 'Descorchalo 1 hora antes de la comida. Al servir la primera copa, hacelo con caída suave desde cierta altura para que el vino "respire" al chocar con las paredes del cristal.',
        rationaleQuestion: '¿Por qué un corte de guarda es insustituible para guisos y cocciones lentas?',
        chemicalRationale:
          'Exige platos de olla y larga cocción como guiso de lentejas, puchero de bodegón, ragú, carnes maduradas y quesos duros en sobremesa. Sus matices evolucionados se funden por afinidad con caldos espesos y sabores concentrados, sosteniendo la intensidad de principio a fin.',
        pairingMetrics: [
          { label: 'FINAL LARGO Y PROFUNDO', percentage: 98, variant: 'wine' },
          { label: 'SUAVIDAD Y MADUREZ', percentage: 96, variant: 'zinc' },
          { label: 'IDEAL PARA GUISOS', percentage: 90, variant: 'amber' },
        ],
        affinities: [
          { id: 'guiso-de-lentejas', label: 'Guiso de lentejas de olla' },
          { id: 'puchero-bodegon', label: 'Puchero de bodegón' },
          { id: 'tabla-quesos-duros', label: 'Tabla de quesos duros estacionados' },
        ],
        contrasts: [
          { id: 'asado-tira', label: 'Asado' },
        ],
        enrichedContrasts: [
          {
            id: 'asado-tira',
            title: 'Asado',
            badge: 'EQUILIBRIO EN BOCA',
            description:
              'La carne jugosa y dorada a la parrilla refresca el paso de un corte maduro y permite lucir sus notas de guarda sin cansar el paladar.',
            imageUrl: LOCAL_FOOD_IMAGES.asadoTira,
            isFeatured: true,
          },
        ],
        clashes: [
          { target: 'Pescados y mariscos de todo tipo', reason: 'choque catastrófico de taninos terciarios con yodo' },
          { target: 'Platos ligeros al vapor', reason: 'el vino aniquila cualquier matiz delicado' },
        ],
        witnessBottles: [
          { winery: 'Flechas de los Andes', label: 'Gran Corte (Malbec-Syrah-Cabernet Franc)', region: 'Vista Flores, Tunuyán', vintage: '2019', catalogWineId: 118 },
          { winery: 'Bodegas López', label: 'Montchenot Gran Reserva 15 Años', region: 'Maipú, Mendoza', vintage: '2008', catalogWineId: 119 },
        ],
      },
    ],
  },

  torrontes: {
    id: 'torrontes',
    name: 'Torrontés',
    category: 'blanco',
    shortTag: 'AROMÁTICO SALTA',
    tagline: 'Cepa autóctona argentina; exuberancia floral (azahar, jazmín) con una entrada filosa y estrictamente seca en boca.',
    originNote: 'Valles Calchaquíes (Cafayate, Cachi) y Famatina (La Rioja).',
    grapeImageUrl: torrontesGrapeImg,
    styles: [
      {
        styleId: 'calchaqui',
        styleName: 'Seco y Expresivo de Altura',
        acidity: 'Filosa, cítrica y lineal',
        body: 'Ligero a medio, con entrada crujiente',
        servingTemperature: '8 °C a 10 °C',
        glassware: 'Copa Tulipán o degustación blanca',
        serviceTip: 'Servir bien frío en frapera a 9 °C para mantener su chispa refrescante.',
        serviceTipTitle: 'Temperatura Fresca y Frapera',
        serviceMetadata: { label: 'SERVICIO EN FRAPERA', value: '9 °C' },
        practicalTip: '¿Frapera express en 10 minutos? Sumergí la botella en un bowl con agua, cubitos de hielo y un puñado de sal gruesa. Enfría el doble de rápido que el freezer sin alterar los aromas.',
        rationaleQuestion: '¿Por qué el Torrontés vence al picante y la grasa de la cocina criolla?',
        chemicalRationale:
          'Brilla con empanadas salteñas jugosas, locro criollo, ceviches, sushi nikkei, quesos de cabra y platos especiados o picantes. Su perfil floral contrasta con la grasa de la fritura y el ají, refrescando el paladar y apagando el picor entre bocado y bocado.',
        pairingMetrics: [
          { label: 'ALIVIA EL PICANTE', percentage: 95, variant: 'amber' },
          { label: 'FRESCURA CHISPEANTE', percentage: 93, variant: 'zinc' },
          { label: 'LIMPIEZA TOTAL', percentage: 91, variant: 'wine' },
        ],
        affinities: [
          { id: 'sushi-nikkei', label: 'Sushi y rolls nikkei' },
        ],
        contrasts: [
          { id: 'empanadas-carne-cuchillo', label: 'Empanadas de carne a cuchillo' },
          { id: 'locro-criollo', label: 'Locro criollo tradicional' },
        ],
        clashes: [
          { target: 'Carnes rojas a las brasas', reason: 'ausencia total de taninos deja el paladar grasoso e indefenso' },
          { target: 'Postres muy azucarados', reason: 'la acidez seca del vino se transforma en amargor desagradable' },
        ],
        witnessBottles: [
          { winery: 'Nido del Tigre', label: 'Blanco de Jardín Torrontés Centenario', region: 'Cafayate, Salta', vintage: '2023', catalogWineId: 120 },
          { winery: 'El Esteco', label: 'Old Vines 1946 Torrontés', region: 'Valles Calchaquíes', vintage: '2022', catalogWineId: 121 },
        ],
      },
    ],
  },

  'sauvignon-blanc': {
    id: 'sauvignon-blanc',
    name: 'Sauvignon Blanc',
    category: 'blanco',
    shortTag: 'CÍTRICO & MINERAL',
    tagline: 'Herbáceo, cítrico, notas de ruda y pasto fresco cortado con acidez vertical y mineral.',
    originNote: 'Gualtallary (Tupungato) y Costa Atlántica (Chapadmalal).',
    grapeImageUrl: sauvignonBlancGrapeImg,
    styles: [
      {
        styleId: 'mineral',
        styleName: 'Acidez Tensa y Marina',
        acidity: 'Eléctrica, cítrica y filosa',
        body: 'Ligero y sumamente ágil',
        servingTemperature: '8 °C a 10 °C',
        glassware: 'Copa Sauvignon Blanc de boca estrecha',
        serviceTip: 'Una hora de heladera previa (8-9 °C) para que resalte su filo cítrico.',
        serviceTipTitle: 'Enfriado y Conservación Marina',
        serviceMetadata: { label: 'TIEMPO EN FRÍO', value: '60 MIN' },
        practicalTip: 'Mantenelo entre 8 °C y 9 °C. Si vas a tomarlo al aire libre, envolvé la botella en un repasador húmedo frío para que no se caliente en la mesa y mantenga su filo cítrico.',
        rationaleQuestion: '¿Por qué el Sauvignon Blanc es el mejor socio de mariscos y frituras?',
        chemicalRationale:
          'Acompaña a la perfección rabas, langostinos, ceviches, ensaladas crujientes, quesos frescos y milanesas doradas. Actúa por contraste como un golpe de limón recién exprimido sobre el plato: corta el aceite, aligera preparaciones intensas y realza la frescura marina.',
        pairingMetrics: [
          { label: 'FRESCURA CÍTRICA', percentage: 96, variant: 'amber' },
          { label: 'CORTA EL ACEITE', percentage: 94, variant: 'wine' },
          { label: 'SENSACIÓN FRESCA', percentage: 90, variant: 'zinc' },
        ],
        affinities: [
          { id: 'sushi-nikkei', label: 'Sushi y rolls nikkei' },
          { id: 'paella-mariscos', label: 'Paella y arroces con mariscos' },
        ],
        contrasts: [
          { id: 'locro-criollo', label: 'Locro criollo tradicional' },
          { id: 'milanesa-frita', label: 'Milanesa frita tradicional' },
        ],
        clashes: [
          { target: 'Cortes vacunos con costra de grasa caliente', reason: 'el ácido filoso choca con el colágeno provocando sabor agrio' },
          { target: 'Salsas cremosas pesadas de queso azul', reason: 'rompe la emulsión de forma desagradable' },
        ],
        witnessBottles: [
          { winery: 'Zorzal Wines', label: 'Eggo Blanc de Calcáreo Sauvignon Blanc', region: 'Gualtallary, Mendoza', vintage: '2022', catalogWineId: 122 },
          { winery: 'Bodega Salentein', label: 'Primus Sauvignon Blanc', region: 'Valle de Uco, Mendoza', vintage: '2021', catalogWineId: 123 },
        ],
      },
    ],
  },

  chardonnay: {
    id: 'chardonnay',
    name: 'Chardonnay',
    category: 'blanco',
    shortTag: 'CRIANZA & MANTECA',
    tagline: 'La versatilidad reina: desde frescura mineral y cítrica hasta la voluptuosidad mantecosa de la crianza en roble.',
    originNote: 'Gualtallary, San Pablo y valles patagónicos.',
    grapeImageUrl: chardonnayGrapeImg,
    styles: [
      {
        styleId: 'inox',
        styleName: 'Sin Madera (Joven & Mineral)',
        acidity: 'Tensa, málica y crujiente',
        body: 'Medio y fluido',
        servingTemperature: '8 °C a 10 °C',
        glassware: 'Copa Tulipán para blancos jóvenes',
        serviceTip: 'Servir directo de la heladera en frapera para conservar su vivacidad.',
        serviceTipTitle: 'Frescura Mineral y Servicio Ligero',
        serviceMetadata: { label: 'TEMPERATURA DE SERVICIO', value: '9 °C' },
        practicalTip: 'Directo de la heladera a la copa (unos 8-9 °C). Es conveniente servir de a medias copas para que no gane temperatura en la mesa y mantenga su textura crujiente.',
        rationaleQuestion: '¿Por qué un Chardonnay sin madera respeta la sutileza de la cocina de mar?',
        chemicalRationale:
          'Ideal para sushi, paellas de mariscos, pescados blancos a la plancha, tiraditos y ensaladas con hojas verdes. Su perfil limpio acompaña por afinidad los sabores marinos más delicados y refresca el paladar sin aportar notas tostadas que opaquen el plato.',
        pairingMetrics: [
          { label: 'TRAGO LIGERO Y LIMPIO', percentage: 94, variant: 'zinc' },
          { label: 'LIMPIA EL PALADAR', percentage: 91, variant: 'amber' },
          { label: 'COMPAÑERO DEL MAR', percentage: 88, variant: 'wine' },
        ],
        affinities: [
          { id: 'sushi-nikkei', label: 'Sushi y rolls nikkei' },
          { id: 'paella-mariscos', label: 'Paella y arroces con mariscos' },
        ],
        contrasts: [
          { id: 'pescado-rio-parrilla', label: 'Pescado de río a la parrilla' },
        ],
        clashes: [
          { target: 'Carnes rojas a las brasas', reason: 'cuerpo insuficiente para lidiar con grasas pesadas' },
          { target: 'Guisos de olla concentrados', reason: 'queda completamente borrado por los jugos espesos' },
        ],
        witnessBottles: [
          { winery: 'Catena Zapata', label: 'Appellation Tupungato Chardonnay', region: 'Tupungato, Valle de Uco', vintage: '2022', catalogWineId: 124 },
        ],
      },
      {
        styleId: 'crianza',
        styleName: 'Con Madera (Crianza en Roble & Untuoso)',
        acidity: 'Media, untuosa y cremosa',
        body: 'Pleno, mantecoso y envolvente',
        servingTemperature: '10 °C a 12 °C',
        glassware: 'Copa Borgoña ancha para oxigenar ésteres terciarios',
        serviceTip: 'No servirlo helado (11-12 °C) para que se luzcan sus aromas a manteca y tostado.',
        serviceTipTitle: 'Temperatura Templada para Crianza',
        serviceMetadata: { label: 'TEMPERATURA MÍNIMA', value: '11 °C' },
        practicalTip: 'No lo sirvas helado. Si estuvo en la heladera, retiralo 20 minutos antes de descorchar (11-12 °C): el frío excesivo "duerme" la manteca y los aromas nobles de la barrica.',
        rationaleQuestion: '¿Por qué el Chardonnay con barrica abraza platos cremosos y pescados grasos?',
        chemicalRationale:
          'Se luce junto a salmón grillado, pollo de campo al horno, pastas rellenas con crema, hongos y mollejas doradas. Acompaña por afinidad las salsas emulsionadas, la manteca y los dorados al horno, equilibrando la riqueza del plato con un final elegante.',
        pairingMetrics: [
          { label: 'TEXTURA MANTECOSA', percentage: 96, variant: 'amber' },
          { label: 'CUERPO Y UNTUOSIDAD', percentage: 93, variant: 'zinc' },
          { label: 'EQUILIBRIO ELEGANTE', percentage: 89, variant: 'wine' },
        ],
        affinities: [
          { id: 'salmon-trucha-patagonica', label: 'Salmón rosado y trucha patagónica' },
          { id: 'pastas-rellenas-cordero-hongos', label: 'Pastas rellenas con crema u hongos' },
          { id: 'achuras', label: 'Mollejas doradas' },
        ],
        contrasts: [
          { id: 'merluza-negra', label: 'Merluza negra patagónica' },
        ],
        clashes: [
          { target: 'Ceviches con alto jugo de lima', reason: 'el ácido cítrico puro corta la untuosidad láctica generando textura áspera' },
          { target: 'Ensaladas con vinagres crudos', reason: 'choque directo con las notas de barrica' },
        ],
        witnessBottles: [
          { winery: 'Terrazas de los Andes', label: 'Grand Chardonnay', region: 'Gualtallary, Valle de Uco', vintage: '2021', catalogWineId: 125 },
          { winery: 'Catena Zapata', label: 'Adrianna Vineyard White Bones', region: 'Gualtallary, Tupungato', vintage: '2020', catalogWineId: 126 },
        ],
      },
    ],
  },

  rosados: {
    id: 'rosados',
    name: 'Vinos Rosados',
    category: 'rosado',
    shortTag: 'FRESCO & FRUTAL',
    tagline: 'El gran puente gastronómico: la acidez vibrante de un blanco combinada con la suave estructura tánica de un tinto joven.',
    originNote: 'Valle de Uco y Patagonia.',
    grapeImageUrl: copaVinoRosadoImg,
    styles: [
      {
        styleId: 'gastronomico',
        styleName: 'Rosé Seco Gastronómico',
        acidity: 'Vibrante y refrescante',
        body: 'Ligero a medio con textura en boca',
        tannins: 'Sutiles trazas fenólicas de maceración corta',
        servingTemperature: '9 °C a 12 °C',
        glassware: 'Copa Tulipán o copa Borgoña mediana',
        serviceTip: 'Servir en frapera fresca a 10 °C para acompañar comidas de principio a fin.',
        serviceTipTitle: 'Servicio en Frapera Continua',
        serviceMetadata: { label: 'TEMPERATURA DE CAVA', value: '10 °C' },
        practicalTip: 'Mantenelo en frapera con hielo durante toda la comida. Si no tenés frapera, serví una copa y guardá la botella en la puerta de la heladera entre rondas para cuidar su frescura.',
        rationaleQuestion: '¿Por qué el rosado funciona como el comodín perfecto entre tierra y mar?',
        chemicalRationale:
          'Abarca desde paellas, arroces con mariscos y sushi hasta choripán, milanesas, achuras y picadas variadas. Combina frescura para limpiar grasas de embutidos por contraste con delicadeza suficiente para acompañar platos de mar sin imponerse sobre ellos.',
        pairingMetrics: [
          { label: 'GRAN COMODÍN DE MESA', percentage: 95, variant: 'amber' },
          { label: 'FRESCURA DESENGRASANTE', percentage: 92, variant: 'wine' },
          { label: 'AROMAS FRESCOS', percentage: 87, variant: 'zinc' },
        ],
        affinities: [
          { id: 'paella-mariscos', label: 'Paella y arroces con mariscos' },
          { id: 'sushi-nikkei', label: 'Sushi y rolls nikkei' },
          { id: 'choripan', label: 'Choripán tradicional' },
        ],
        contrasts: [
          { id: 'achuras', label: 'Mollejas y achuras crocantes' },
          { id: 'milanesa-frita', label: 'Milanesa frita tradicional' },
        ],
        clashes: [
          { target: 'Guisos de olla contundentes', reason: 'el peso del caldo espeso neutraliza los aromas sutiles del rosado' },
          { target: 'Quesos azules híper salados', reason: 'el moho penicillium aplasta la frescura del vino' },
        ],
        witnessBottles: [
          { winery: 'Bodega Renacer', label: 'Punto Final Orgánico Rosé Malbec', region: 'Luján de Cuyo, Mendoza', vintage: '2023', catalogWineId: 127 },
          { winery: 'Rosell Boher', label: 'Antonieta Pinot Noir Rosé', region: 'Valle de Uco, Mendoza', vintage: '2022', catalogWineId: 128 },
          { winery: 'Bodega Foster Lorca', label: 'Indomable Rosé de Malbec (Espumoso)', region: 'Perdriel, Luján de Cuyo', vintage: 'NV', catalogWineId: 129 },
        ],
      },
    ],
  },

  naranjos: {
    id: 'naranjos',
    name: 'Vinos Naranjos',
    category: 'naranjo',
    shortTag: 'MACERACIÓN & PIEL',
    tagline: 'Blancos vinificados como tintos; fermentados con pieles y orujos, aportando taninos tenues, acidez filosa y textura táctil.',
    originNote: 'Paraje Altamira, Cafayate y Lavalle.',
    grapeImageUrl: copaVinoNaranjoImg,
    styles: [
      {
        styleId: 'macerado',
        styleName: 'Maceración Prolongada & Textura',
        acidity: 'Alta y punzante',
        body: 'Medio con volumen táctil',
        tannins: 'Textura granulosa fina de hollejo blanco',
        servingTemperature: '10 °C a 12 °C',
        glassware: 'Copa Tulipán amplia o Burdeos mediana',
        serviceTip: 'Servir a temperatura de cava (11 °C) para disfrutar su textura sin asperezas.',
        serviceTipTitle: 'Atemperado de Hollejos',
        serviceMetadata: { label: 'TEMPERATURA DE CAVA', value: '11 °C' },
        practicalTip: 'Temperatura intermedia (11 °C). No lo enfríes tanto como un blanco común porque los taninos de piel blanca se vuelven ásperos: 20 minutos de heladera previa son ideales.',
        rationaleQuestion: '¿Por qué el vino naranjo es el secreto para limpiar achuras y quesos intensos?',
        chemicalRationale:
          'Brilla frente a mollejas, chinchulines, riñones a la parrilla, tablas de quesos duros y carnes sazonadas. Su agarre y frescura cortan por contraste la grasa abundante y la crocancia de las achuras, limpiando la boca para seguir disfrutando la parrillada.',
        pairingMetrics: [
          { label: 'CUERPO Y CARÁCTER', percentage: 97, variant: 'amber' },
          { label: 'AGARRE JUSTO', percentage: 91, variant: 'wine' },
          { label: 'SENSACIÓN EN BOCA', percentage: 89, variant: 'zinc' },
        ],
        affinities: [
          { id: 'achuras', label: 'Mollejas y achuras crocantes' },
          { id: 'tabla-quesos-duros', label: 'Tabla de quesos duros estacionados' },
        ],
        contrasts: [
          { id: 'bife-de-chorizo', label: 'Bife de chorizo' },
          { id: 'choripan', label: 'Choripán tradicional' },
        ],
        clashes: [
          { target: 'Postres dulces de repostería', reason: 'los taninos rústicos de piel blanca chocan con el almíbar y azúcar' },
          { target: 'Pescados blancos hervidos', reason: 'la textura de pieles oculta la suavidad del pescado magro' },
        ],
        witnessBottles: [
          { winery: 'Bodega Luigi Bosca', label: 'Apuntes Naranjo', region: 'Luján de Cuyo, Mendoza', vintage: '2022', catalogWineId: 130 },
          { winery: 'Matias Riccitelli', label: 'Torrontés Brutal Naranjo', region: 'Cafayate, Salta', vintage: '2021', catalogWineId: 131 },
        ],
      },
    ],
  },
};

/**
 * 23 Platos Concretos Tradicionales
 */
export const DISH_PAIRINGS: Record<string, DishPairingEntry> = {
  // --- FUEGOS ---
  'asado-tira': {
    id: 'asado-tira',
    familyId: 'fuegos',
    name: 'Asado',
    tagline: 'Tira de asado dorada a buen fuego sobre brasas firmes: costra crocante por fuera, carne jugosa y grasa sabrosa junto al hueso.',
    foodImageUrl: asadoDeTiraFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos clásica de cáliz amplio',
    serviceTip: 'Servir el tinto a temperatura fresca de bodega (16 °C) para equilibrar la carne caliente.',
    chemicalRationale:
      'El dorado crocante exterior y la grasa junto al hueso piden tintos con cuerpo y taninos presentes (Malbec tradicional o Cabernet Sauvignon) que limpien el paladar entre bocado y bocado.',
    affinities: [
      { id: 'malbec', label: 'Malbec Tradicional (Crianza)', styleAnchor: 'tradicional' },
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon Reserva' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Altura' },
      { id: 'blends-de-guarda', label: 'Blend Gran Reserva' },
    ],
    clashes: [
      { target: 'Blancos jóvenes sin madera', reason: 'acidez y cuerpo insuficientes ante la grasa densa del corte' },
      { target: 'Espumantes dulces o demi-sec', reason: 'el azúcar residual colisiona desagradablemente con la grasa caliente y el humo' },
    ],
    witnessBottles: [
      { winery: 'Bodega Dante Robino', label: "The President's Malbec", region: 'Perdriel, Luján de Cuyo', vintage: '2020', catalogWineId: 132 },
      { winery: 'Cadus Wines', label: 'Single Vineyard Finca Las Torcazas Malbec', region: 'Luján de Cuyo', vintage: '2021', catalogWineId: 101 },
    ],
  },

  'bife-de-chorizo': {
    id: 'bife-de-chorizo',
    familyId: 'fuegos',
    name: 'Bife de chorizo',
    tagline: 'Corte ancho y tierno de la parte trasera del lomo, con borde de grasa dorada y centro bien jugoso a la parrilla.',
    foodImageUrl: bifeDeChorizoFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos clásica',
    serviceTip: 'Servir a punto jugoso para que los jugos de la carne interactúen con la fruta del vino.',
    chemicalRationale:
      'Su carne jugosa pide tintos envolventes pero amables, como un Malbec tradicional o un Cabernet Franc, que acompañan los jugos de la carne sin tapar su sabor natural.',
    affinities: [
      { id: 'malbec', label: 'Malbec Tradicional (Crianza)', styleAnchor: 'tradicional' },
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
    ],
    contrasts: [
      { id: 'naranjos', label: 'Vino Naranjo estructurado' },
      { id: 'malbec', label: 'Malbec de Altura (Calcáreo)', styleAnchor: 'altura' },
    ],
    clashes: [
      { target: 'Blancos ligeros neutros', reason: 'anulados inmediatamente por la densidad proteica' },
      { target: 'Cosechas tardías dulces', reason: 'choque azúcares-sal que desfigura la carne' },
    ],
    witnessBottles: [
      { winery: 'Cadus Wines', label: 'Single Vineyard Finca Las Torcazas Malbec', region: 'Luján de Cuyo', vintage: '2021', catalogWineId: 101 },
    ],
  },

  'ojo-de-bife': {
    id: 'ojo-de-bife',
    familyId: 'fuegos',
    name: 'Ojo de bife a la leña',
    tagline: 'Corte tierno con vetas de grasa entreveradas que se funden en la parrilla dejándolo muy sabroso.',
    foodImageUrl: ojoDeBifeFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos o Borgoña amplia',
    serviceTip: 'Decantar 30 minutos previos para abrir los aromas del vino.',
    chemicalRationale:
      'Esa grasa entreverada se equilibra muy bien con un Malbec de altura fresco o un Cabernet Sauvignon, que ayudan a limpiar la boca sin resultar pesados.',
    affinities: [
      { id: 'malbec', label: 'Malbec de Altura (Calcáreo)', styleAnchor: 'altura' },
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Altura' },
    ],
    clashes: [
      { target: 'Blancos jóvenes del año', reason: 'los jugos de la grasa intramuscular sepultan el vino' },
      { target: 'Espumantes dulces', reason: 'incompatibilidad grasa-sacarosa' },
    ],
    witnessBottles: [
      { winery: 'Bodega Monteviejo', label: 'Lindaflor Malbec', region: 'Valle de Uco, Mendoza', vintage: '2020', catalogWineId: 102 },
    ],
  },

  achuras: {
    id: 'achuras',
    familyId: 'fuegos',
    name: 'Mollejas y achuras crocantes',
    tagline: 'Mollejas doradas con limón, chinchulines bien crocantes y riñones a la parrilla.',
    foodImageUrl: mollejasAchurasFoodImg,
    servingTemperature: '10 °C a 12 °C',
    glassware: 'Copa Tulipán amplia o Borgoña',
    serviceTip: 'Servir el vino frío para potenciar el efecto desengrasante entre bocados.',
    chemicalRationale:
      'Al ser cortes bien crocantes, sabrosos y con unas gotas de limón, van mucho mejor con vinos frescos y con agarre suave (como un Naranjo, un Chardonnay con barrica o un Rosado seco) que con tintos muy maderosos.',
    affinities: [
      { id: 'naranjos', label: 'Vinos Naranjos Macerados' },
      { id: 'chardonnay', label: 'Chardonnay Crianza en Roble', styleAnchor: 'crianza' },
    ],
    contrasts: [
      { id: 'rosados', label: 'Rosé Seco Gastronómico' },
      { id: 'syrah', label: 'Syrah Cálido y Especiado' },
    ],
    clashes: [
      { target: 'Tintos Gran Reserva con mucha madera', reason: 'los taninos secantes se vuelven amargos frente al limón y la grasa superficial' },
      { target: 'Vinos dulces de postre', reason: 'choque directo con el perfil salino de las achuras' },
    ],
    witnessBottles: [
      { winery: 'Bodega Luigi Bosca', label: 'Apuntes Naranjo', region: 'Luján de Cuyo', vintage: '2022', catalogWineId: 130 },
    ],
  },

  choripan: {
    id: 'choripan',
    familyId: 'fuegos',
    name: 'Choripán tradicional',
    tagline: 'Chorizo parrillero abierto a la mariposa sobre brasas, servido en pan crocante con chimichurri casero.',
    foodImageUrl: choripanFoodImg,
    servingTemperature: '10 °C a 13 °C',
    glassware: 'Copa Tulipán o degustación',
    serviceTip: 'Bebidas frescas con chispa ácida o burbujas.',
    chemicalRationale:
      'Entre la grasa sabrosa del chorizo y las hierbas con vinagre del chimichurri, lucen muchísimo los vinos bien frescos como un Rosado seco, una Bonarda joven refrescada o un Naranjo.',
    affinities: [
      { id: 'rosados', label: 'Rosé de Malbec (Espumoso o Seco)' },
      { id: 'bonarda', label: 'Bonarda Joven y Frutal' },
    ],
    contrasts: [
      { id: 'naranjos', label: 'Vino Naranjo' },
    ],
    clashes: [
      { target: 'Tintos corpulentos de más de 15 años', reason: 'la rusticidad grasa del chorizo anula la complejidad terciaria' },
      { target: 'Blancos dulces', reason: 'el vinagre del chimichurri genera sabor agrio' },
    ],
    witnessBottles: [
      { winery: 'Foster Lorca', label: 'Indomable Rosé de Malbec', region: 'Luján de Cuyo', vintage: 'NV', catalogWineId: 129 },
    ],
  },

  'cordero-patagonico': {
    id: 'cordero-patagonico',
    familyId: 'fuegos',
    name: 'Cordero patagónico al asador',
    tagline: 'Carne sabrosa cocida al asador cruzado, tierna por dentro y con aroma limpio a hierbas y brasa.',
    foodImageUrl: corderoPatagonicoFoodImg,
    servingTemperature: '14 °C a 16 °C',
    glassware: 'Copa Borgoña de cáliz amplio',
    serviceTip: 'Maridaje por identidad regional (terruño patagónico).',
    chemicalRationale:
      'Su sabor intenso pero delicado combina muy bien con la elegancia de un Pinot Noir patagónico por afinidad regional, o con un Cabernet Sauvignon si el corte está bien dorado.',
    affinities: [
      { id: 'pinot-noir', label: 'Pinot Noir Patagónico' },
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon' },
    ],
    contrasts: [
      { id: 'merlot', label: 'Merlot de Zona Fría' },
    ],
    clashes: [
      { target: 'Blancos ligeros florales', reason: 'la potencia del cordero tapa completamente el vino' },
      { target: 'Vinos con azúcar residual', reason: 'la grasa densa no admite dulzores almibarados' },
    ],
    witnessBottles: [
      { winery: 'Familia Schroeder', label: 'Saurus Barrel Fermented Pinot Noir', region: 'San Patricio del Chañar', vintage: '2021', catalogWineId: 111 },
    ],
  },

  'bondiola-cerdo': {
    id: 'bondiola-cerdo',
    familyId: 'fuegos',
    name: 'Bondiola y cortes de cerdo a la brasa',
    tagline: 'Corte suculento de cerdo con grasa entreverada y exterior dorado a la parrilla o al horno lento.',
    foodImageUrl: bondiolaFoodImg,
    servingTemperature: '15 °C a 17 °C',
    glassware: 'Copa Burdeos clásica',
    serviceTip: 'Un tinto sedoso acompaña la textura sin secar la carne.',
    chemicalRationale:
      'Como la grasa del cerdo es más suave y dulce que la vacuna, va de maravilla con tintos redondos y poco secantes como un Merlot o un Syrah cálido.',
    affinities: [
      { id: 'merlot', label: 'Merlot Sedoso y Frutal' },
      { id: 'syrah', label: 'Syrah Cálido' },
    ],
    contrasts: [
      { id: 'bonarda', label: 'Bonarda Joven' },
    ],
    clashes: [
      { target: 'Tintos de extrema extracción tánica', reason: 'secan la delicadeza del cerdo' },
      { target: 'Blancos sin cuerpo', reason: 'la grasa porcina los supera' },
    ],
    witnessBottles: [
      { winery: 'Finca La Anita', label: 'Anita by Finca La Anita Merlot', region: 'Agrelo, Luján de Cuyo', vintage: '2020', catalogWineId: 116 },
    ],
  },

  // --- OLLAS Y GUISOS ---
  'locro-criollo': {
    id: 'locro-criollo',
    familyId: 'ollas-y-guisos',
    name: 'Locro criollo tradicional',
    tagline: 'Clásico guiso espeso de maíz blanco, porotos, zapallo, cerdo, panceta y salsa picante (quiquirimichi) al servir.',
    foodImageUrl: locroFoodImg,
    servingTemperature: '8 °C a 10 °C',
    glassware: 'Copa Tulipán para blancos aromáticos',
    serviceTip: 'Servir blanco o rosado bien frío para contrastar la temperatura y untuosidad del guiso.',
    chemicalRationale:
      'Al ser un plato caliente, cremoso y con un toque picante, contrasta muy bien con blancos aromáticos bien fríos (Torrontés o Sauvignon Blanc) que refrescan y alivianan cada cucharada.',
    affinities: [
      { id: 'torrontes', label: 'Torrontés Seco de Altura' },
      { id: 'sauvignon-blanc', label: 'Sauvignon Blanc Mineral' },
    ],
    contrasts: [
      { id: 'bonarda', label: 'Bonarda Joven (fresco a 13 °C)' },
      { id: 'rosados', label: 'Rosé Gastronómico' },
    ],
    clashes: [
      { target: 'Tintos con alta crianza en roble y alcohol', reason: 'el alcohol potencia el picor del quiquirimichi y la madera choca con el zapallo' },
      { target: 'Blancos mantecosos con maloláctica', reason: 'duplican la pesadez láctica del guiso' },
    ],
    witnessBottles: [
      { winery: 'Nido del Tigre', label: 'Blanco de Jardín Torrontés Centenario', region: 'Cafayate, Salta', vintage: '2023', catalogWineId: 120 },
    ],
  },

  'guiso-de-lentejas': {
    id: 'guiso-de-lentejas',
    familyId: 'ollas-y-guisos',
    name: 'Guiso de lentejas de olla',
    tagline: 'Guiso sustancioso cocido a fuego lento con lentejas, chorizo colorado, panceta y carne tierna.',
    foodImageUrl: guisoLentejasFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos Gran Reserva',
    serviceTip: 'Decantar el vino 30 minutos; el guiso caliente pide tintos con volumen y estructura.',
    chemicalRationale:
      'Sus sabores profundos y el toque ahumado del chorizo colorado encuentran gran armonía en un Blend de guarda evolucionado o un Syrah con notas especiadas.',
    affinities: [
      { id: 'blends-de-guarda', label: 'Blend Gran Reserva de Guarda' },
      { id: 'syrah', label: 'Syrah Especiado' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
    ],
    clashes: [
      { target: 'Blancos jóvenes ligeros', reason: 'se pierden completamente en la densidad del caldo' },
      { target: 'Espumantes dulces', reason: 'desfigura el pimentón ahumado' },
    ],
    witnessBottles: [
      { winery: 'Flechas de los Andes', label: 'Gran Corte', region: 'Valle de Uco', vintage: '2019', catalogWineId: 118 },
    ],
  },

  'puchero-bodegon': {
    id: 'puchero-bodegon',
    familyId: 'ollas-y-guisos',
    name: 'Puchero de bodegón',
    tagline: 'Clásico de bodegón con osobuco, caracú, panceta, garbanzos y verduras tiernas cocidas en caldo sabroso.',
    foodImageUrl: pucheroFoodImg,
    servingTemperature: '15 °C a 17 °C',
    glassware: 'Copa Burdeos tradicional',
    serviceTip: 'Servir a temperatura de bodega fresca.',
    chemicalRationale:
      'Es una cocción húmeda, suave y suculenta que agradece tintos redondos y francos, como un Malbec tradicional o un Blend maduro, sin asperezas que choquen con las verduras.',
    affinities: [
      { id: 'blends-de-guarda', label: 'Blend Gran Reserva' },
      { id: 'malbec', label: 'Malbec Tradicional (Crianza)', styleAnchor: 'tradicional' },
    ],
    contrasts: [
      { id: 'bonarda', label: 'Bonarda Jugosa' },
    ],
    clashes: [
      { target: 'Blancos ácidos filosos sin madera', reason: 'el caldo caliente anula los aromas cítricos' },
      { target: 'Tintos hiper-jóvenes astringentes', reason: 'aspereza desagradable con las verduras hervidas' },
    ],
    witnessBottles: [
      { winery: 'Ricardo Santos', label: 'El Malbec de Ricardo Santos', region: 'Russell, Maipú', vintage: '2021', catalogWineId: 133 },
    ],
  },

  'pastel-de-papas': {
    id: 'pastel-de-papas',
    familyId: 'ollas-y-guisos',
    name: 'Pastel de papas tradicional',
    tagline: 'Base jugosa de carne picada sazonada con cebolla y especias, cubierta con puré cremoso gratinado al horno.',
    foodImageUrl: pastelDePapasFoodImg,
    servingTemperature: '15 °C a 17 °C',
    glassware: 'Copa Burdeos clásica',
    serviceTip: 'Un tinto jugoso y equilibrado.',
    chemicalRationale:
      'La suavidad y calidez del puré gratinado equilibran la fuerza de un Cabernet Sauvignon o un Malbec clásico, logrando un bocado muy armonioso.',
    affinities: [
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon Equilibrado' },
      { id: 'malbec', label: 'Malbec Tradicional', styleAnchor: 'tradicional' },
    ],
    contrasts: [
      { id: 'bonarda', label: 'Bonarda Frutal' },
    ],
    clashes: [
      { target: 'Blancos sin cuerpo', reason: 'la consistencia del puré los diluye' },
      { target: 'Tintos verdes con sobre-extracción', reason: 'chocan con la nuez moscada y el gratinado' },
    ],
    witnessBottles: [
      { winery: 'Bodega Simonassi', label: 'Cabernet Sauvignon San Rafael', region: 'San Rafael', vintage: '2020', catalogWineId: 106 },
    ],
  },

  // --- PASTAS ---
  'fideos-tuco-estofado': {
    id: 'fideos-tuco-estofado',
    familyId: 'pastas',
    name: 'Fideos con tuco y estofado',
    tagline: 'Tallarines caseros con salsa de tomate cocida despacio y carne estofada que se deshace con el tenedor.',
    foodImageUrl: fideosConTucoFoodImg,
    servingTemperature: '15 °C a 17 °C',
    glassware: 'Copa Burdeos mediana',
    serviceTip: 'Servir a 16 °C; la acidez del vino debe vibrar con la del tomate.',
    chemicalRationale:
      'La frescura ácida del tomate pide tintos jugosos y amables como una Bonarda o un Cabernet Franc, o bien un Malbec clásico que acompañe la carne del estofado.',
    affinities: [
      { id: 'bonarda', label: 'Bonarda Joven y Frutal' },
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
    ],
    contrasts: [
      { id: 'malbec', label: 'Malbec Tradicional', styleAnchor: 'tradicional' },
    ],
    clashes: [
      { target: 'Blancos dulces o licorosos', reason: 'el dulzor con tomate ácido genera un efecto agridulce discordante' },
      { target: 'Tintos con taninos secantes y verdes', reason: 'la acidez del tomate exacerba la astringencia del tanino' },
    ],
    witnessBottles: [
      { winery: 'Finca Las Moras', label: 'Mora Negra Blend', region: 'San Juan', vintage: '2019', catalogWineId: 114 },
    ],
  },

  'pastas-rellenas-cordero-hongos': {
    id: 'pastas-rellenas-cordero-hongos',
    familyId: 'pastas',
    name: 'Pastas rellenas con hongos y cordero',
    tagline: 'Sorrentinos o raviolones caseros de relleno sabroso, servidos con hongos salteados y un toque de crema.',
    foodImageUrl: pastaRellenaHongosFoodImg,
    servingTemperature: '14 °C a 16 °C',
    glassware: 'Copa Borgoña ancha',
    serviceTip: 'Servir en copa ancha para apreciar la complejidad de hongos y sotobosque.',
    chemicalRationale:
      'Los aromas de hongos y la salsa cremosa se lucen junto a la suavidad de un Pinot Noir o la textura envolvente de un Chardonnay con paso por roble.',
    affinities: [
      { id: 'pinot-noir', label: 'Pinot Noir Complejo' },
      { id: 'chardonnay', label: 'Chardonnay Crianza en Roble', styleAnchor: 'crianza' },
    ],
    contrasts: [
      { id: 'merlot', label: 'Merlot Sedoso' },
    ],
    clashes: [
      { target: 'Blancos jóvenes de acidez filosa', reason: 'rompen la cremosidad de la salsa' },
      { target: 'Tintos tánicos duros', reason: 'secan la delicadeza del relleno' },
    ],
    witnessBottles: [
      { winery: 'Domaine Nico', label: 'Le Paradis Pinot Noir', region: 'Gualtallary', vintage: '2020', catalogWineId: 112 },
    ],
  },

  'risotto-hongos': {
    id: 'risotto-hongos',
    familyId: 'pastas',
    name: 'Risotto de hongos y setas silvestres',
    tagline: 'Arroz cremoso cocido con caldo casero, manteca, queso parmesano y hongos aromáticos.',
    foodImageUrl: risotoDeHongosFoodImg,
    servingTemperature: '14 °C a 16 °C',
    glassware: 'Copa Borgoña',
    serviceTip: 'Servir a temperatura fresca.',
    chemicalRationale:
      'Su textura suave y mantecosa pide vinos delicados y sin asperezas: un Pinot Noir elegante, un Merlot sedoso o un Chardonnay con barrica.',
    affinities: [
      { id: 'pinot-noir', label: 'Pinot Noir Elegante' },
      { id: 'merlot', label: 'Merlot Sedoso' },
    ],
    contrasts: [
      { id: 'chardonnay', label: 'Chardonnay con Barrica', styleAnchor: 'crianza' },
    ],
    clashes: [
      { target: 'Cabernet Sauvignon hiper-joven', reason: 'la astringencia corta bruscamente la textura mantecosa del risotto' },
      { target: 'Espumantes dulces', reason: 'incompatibilidad con el umami de las setas' },
    ],
    witnessBottles: [
      { winery: 'Puramun', label: 'Puramun Pinot Noir', region: 'Valle de Uco', vintage: '2022', catalogWineId: 113 },
    ],
  },

  // --- RÍO Y MAR ---
  'salmon-trucha-patagonica': {
    id: 'salmon-trucha-patagonica',
    familyId: 'rio-y-mar',
    name: 'Salmón rosado y trucha patagónica',
    tagline: 'Pescados del sur de carne tierna y sabrosa, cocidos a la plancha o sellados con piel crocante.',
    foodImageUrl: truchaSalmonFoodImg,
    servingTemperature: '10 °C a 13 °C',
    glassware: 'Copa Borgoña amplia',
    serviceTip: 'El puente perfecto entre un blanco con volumen o un tinto etéreo.',
    chemicalRationale:
      'Su carne suave y grasosa se lleva ideal con un Chardonnay con paso por roble o un Pinot Noir ligero de clima frío, evitando tintos pesados que tapen su sabor.',
    affinities: [
      { id: 'chardonnay', label: 'Chardonnay Crianza en Roble', styleAnchor: 'crianza' },
      { id: 'pinot-noir', label: 'Pinot Noir Patagónico' },
    ],
    contrasts: [
      { id: 'rosados', label: 'Rosé Gastronómico' },
    ],
    clashes: [
      { target: 'Cabernet Sauvignon o Malbec concentrado', reason: 'los taninos condensados reaccionan con el aceite de pescado provocando gusto a hierro oxidado' },
      { target: 'Vinos de cosecha tardía', reason: 'arruinan la sutileza de la carne rosada' },
    ],
    witnessBottles: [
      { winery: 'Terrazas de los Andes', label: 'Grand Chardonnay', region: 'Valle de Uco', vintage: '2021', catalogWineId: 125 },
    ],
  },

  'pescado-rio-parrilla': {
    id: 'pescado-rio-parrilla',
    familyId: 'rio-y-mar',
    name: 'Pescado de río a la parrilla (Surubí / Pacú)',
    tagline: 'Pescados de río del Litoral asados a la parrilla con piel dorada, limón y hierbas frescas.',
    foodImageUrl: pescadoDeRiosFoodImg,
    servingTemperature: '12 °C a 14 °C',
    glassware: 'Copa Borgoña o Tulipán amplia',
    serviceTip: 'Servir un tinto sutil refrescado o blanco de buen volumen.',
    chemicalRationale:
      'El toque suave de parrilla en pescados de carne firme permite elegir un Pinot Noir apenas fresco, un Chardonnay joven sin madera o un Rosado seco.',
    affinities: [
      { id: 'pinot-noir', label: 'Pinot Noir Ligero' },
    ],
    contrasts: [
      { id: 'chardonnay', label: 'Chardonnay Inox (Sin madera)', styleAnchor: 'inox' },
      { id: 'rosados', label: 'Rosé Seco' },
    ],
    clashes: [
      { target: 'Tintos corpulentos con mucha madera', reason: 'aniquilan la delicadeza de la carne de río' },
      { target: 'Vinos fortificados o dulces', reason: 'incompatibilidad total con la grasa del río' },
    ],
    witnessBottles: [
      { winery: 'Catena Zapata', label: 'La Linterna Finca Las Piedras Pinot Noir', region: 'Río Negro', vintage: '2019', catalogWineId: 134 },
    ],
  },

  'merluza-negra': {
    id: 'merluza-negra',
    familyId: 'rio-y-mar',
    name: 'Merluza negra patagónica',
    tagline: 'Pescado austral de textura muy tierna y mantecosa que se deshace en láminas suaves.',
    foodImageUrl: merluzaNegraFoodImg,
    servingTemperature: '12 °C a 15 °C',
    glassware: 'Copa Borgoña amplia',
    serviceTip: 'Maridaje de alta gastronomía.',
    chemicalRationale:
      'Su gran untuosidad natural acompaña tanto a un Chardonnay con crianza como a tintos muy suaves de clima frío (Merlot patagónico o Pinot Noir).',
    affinities: [
      { id: 'merlot', label: 'Merlot de Clima Frío' },
      { id: 'chardonnay', label: 'Chardonnay Crianza en Roble', styleAnchor: 'crianza' },
    ],
    contrasts: [
      { id: 'pinot-noir', label: 'Pinot Noir Complejo' },
    ],
    clashes: [
      { target: 'Tintos tánicos y secantes de zonas cálidas', reason: 'generan amargor desagradable' },
      { target: 'Blancos jóvenes excesivamente cítricos', reason: 'desfiguran la textura suntuosa de la merluza' },
    ],
    witnessBottles: [
      { winery: 'Bodega Otronia', label: '45 Rugientes Merlot', region: 'Chubut', vintage: '2021', catalogWineId: 117 },
    ],
  },

  'sushi-nikkei': {
    id: 'sushi-nikkei',
    familyId: 'rio-y-mar',
    name: 'Sushi y cocina nikkei',
    tagline: 'Piezas con pescado fresco, arroz avinagrado, palta, soja y toques cítricos o suavemente picantes.',
    foodImageUrl: sushiFoodImg,
    servingTemperature: '8 °C a 10 °C',
    glassware: 'Copa Tulipán o copa Borgoña mediana',
    serviceTip: 'Vino bien frío que actúe de comodín en cada bocado.',
    chemicalRationale:
      'El vinagre del arroz, la soja y el pescado crudo piden frescura pura: Rosados secos, Torrontés seco de altura o Sauvignon Blanc bien fríos.',
    affinities: [
      { id: 'rosados', label: 'Rosé de Malbec Orgánico' },
      { id: 'torrontes', label: 'Torrontés Seco de Altura' },
      { id: 'sauvignon-blanc', label: 'Sauvignon Blanc Mineral' },
    ],
    contrasts: [
      { id: 'chardonnay', label: 'Chardonnay Inox (Sin madera)', styleAnchor: 'inox' },
    ],
    clashes: [
      { target: 'Tintos tánicos (Cabernet, Malbec reserva)', reason: 'la combinación de taninos con el pescado crudo y la soja genera gusto metálico y amargo' },
      { target: 'Vinos con crianza pesada en roble', reason: 'tapan el shari y el pescado blanco' },
    ],
    witnessBottles: [
      { winery: 'Bodega Renacer', label: 'Punto Final Orgánico Rosé Malbec', region: 'Luján de Cuyo', vintage: '2023', catalogWineId: 127 },
    ],
  },

  'paella-mariscos': {
    id: 'paella-mariscos',
    familyId: 'rio-y-mar',
    name: 'Paella y arroces con mariscos',
    tagline: 'Arroz condimentado con azafrán, langostinos, calamares y mejillones cocidos en su jugo.',
    foodImageUrl: arrozMariscosFoodImg,
    servingTemperature: '9 °C a 12 °C',
    glassware: 'Copa Tulipán amplia',
    serviceTip: 'Servir en frapera a temperatura constante.',
    chemicalRationale:
      'Las especias del azafrán y los sabores del mar combinan muy bien con un Rosado con cuerpo, un Sauvignon Blanc o un Chardonnay joven bien frío.',
    affinities: [
      { id: 'rosados', label: 'Rosé de Pinot Noir Estructurado' },
      { id: 'sauvignon-blanc', label: 'Sauvignon Blanc Cítrico' },
    ],
    contrasts: [
      { id: 'chardonnay', label: 'Chardonnay Inox', styleAnchor: 'inox' },
    ],
    clashes: [
      { target: 'Tintos de gran cuerpo y taninos marcados', reason: 'los mejillones y calamares producen amargor metálico con el tanino' },
      { target: 'Vinos licorosos o dulces', reason: 'choque de azúcar con la salinidad marina' },
    ],
    witnessBottles: [
      { winery: 'Rosell Boher', label: 'Antonieta Pinot Noir Rosé', region: 'Valle de Uco', vintage: '2022', catalogWineId: 128 },
    ],
  },

  // --- CLÁSICOS URBANOS ---
  'empanadas-carne-cuchillo': {
    id: 'empanadas-carne-cuchillo',
    familyId: 'clasicos-urbanos',
    name: 'Empanadas de carne a cuchillo',
    tagline: 'Empanadas jugosas con carne cortada a cuchillo, cebolla de verdeo, huevo duro, comino y pimentón, al horno o fritas.',
    foodImageUrl: empanadasCuchilloFoodImg,
    servingTemperature: '15 °C a 17 °C',
    glassware: 'Copa Burdeos clásica',
    serviceTip: 'Servir recién salidas del horno de barro o fritas.',
    chemicalRationale:
      'El relleno jugoso y condimentado va genial con un Malbec tradicional o un Cabernet Sauvignon, y también contrasta muy bien con un Torrontés seco bien frío.',
    affinities: [
      { id: 'cabernet-sauvignon', label: 'Cabernet Sauvignon Estructurado' },
      { id: 'malbec', label: 'Malbec Tradicional', styleAnchor: 'tradicional' },
    ],
    contrasts: [
      { id: 'torrontes', label: 'Torrontés Seco de Altura' },
    ],
    clashes: [
      { target: 'Blancos sin acidez ni nervio', reason: 'quedan totalmente desdibujados por la grasa del picadillo' },
      { target: 'Vinos de postre dulces', reason: 'arruinan la combinación con el comino y el ají' },
    ],
    witnessBottles: [
      { winery: 'Susana Balbo Wines', label: 'Signature Cabernet Sauvignon', region: 'Valle de Uco', vintage: '2021', catalogWineId: 105 },
    ],
  },

  'milanesa-frita': {
    id: 'milanesa-frita',
    familyId: 'clasicos-urbanos',
    name: 'Milanesa frita tradicional',
    tagline: 'Bife fino empanado y frito hasta quedar dorado y crocante, servido con gajos de limón.',
    foodImageUrl: milanesaFoodImg,
    servingTemperature: '13 °C a 15 °C',
    glassware: 'Copa Tulipán amplia o Burdeos fresca',
    serviceTip: 'Un tinto jugoso y fresco sin madera pesada.',
    chemicalRationale:
      'Lo crocante de la fritura y el limón piden tintos frutales y fáciles de tomar (Malbec joven o Bonarda), o blancos frescos como Sauvignon Blanc para limpiar el paladar.',
    affinities: [
      { id: 'malbec', label: 'Malbec Tradicional (Joven)', styleAnchor: 'tradicional' },
      { id: 'bonarda', label: 'Bonarda Frutal' },
    ],
    contrasts: [
      { id: 'sauvignon-blanc', label: 'Sauvignon Blanc Mineral' },
      { id: 'rosados', label: 'Rosé Gastronómico' },
    ],
    clashes: [
      { target: 'Tintos corpulentos con mucha crianza en roble nuevo', reason: 'la astringencia excesiva seca el rebozado' },
      { target: 'Vinos licorosos dulces', reason: 'choque graso-azucarado indigesto' },
    ],
    witnessBottles: [
      { winery: 'Conclave Wines', label: 'Conclave Nocturno Malbec', region: 'Mendoza', vintage: '2022', catalogWineId: 135 },
    ],
  },

  'pizza-al-molde': {
    id: 'pizza-al-molde',
    familyId: 'clasicos-urbanos',
    name: 'Pizza al molde de muzzarella',
    tagline: 'Masa alta y esponjosa al molde con salsa de tomate casera, abundante muzzarella derretida y orégano.',
    foodImageUrl: pizzaFoodImg,
    servingTemperature: '12 °C a 14 °C',
    glassware: 'Copa Tulipán amplia o vaso de bodegón',
    serviceTip: 'Servir el tinto ligeramente refrescado (20 min de heladera).',
    chemicalRationale:
      'El queso fundido y la acidez del tomate van perfecto con tintos amables y poco astringentes como una Bonarda fresca o un Malbec ligero apenas refrescado.',
    affinities: [
      { id: 'bonarda', label: 'Bonarda Joven y Frutal' },
      { id: 'malbec', label: 'Malbec de Altura (Calcáreo)', styleAnchor: 'altura' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
    ],
    clashes: [
      { target: 'Cabernet Sauvignon con tanino astringente', reason: 'la caseína derretida choca con el tanino secante generando sabor amargo rancio' },
      { target: 'Blancos neutros sin acidez', reason: 'la masa y la muzzarella los anulan' },
    ],
    witnessBottles: [
      { winery: 'Altos Las Hormigas', label: 'Terroir Orgánico Malbec', region: 'Luján de Cuyo', vintage: '2021', catalogWineId: 104 },
    ],
  },

  // --- QUESOS Y CHARCUTERÍA ---
  'tabla-quesos-duros': {
    id: 'tabla-quesos-duros',
    familyId: 'quesos-charcuteria',
    name: 'Tabla de quesos maduros y duros (Sobremesa)',
    tagline: 'Lascas de quesos duros estacionados como Parmesano, Sardo o Provolone curado, pensados para picar sin apuro.',
    foodImageUrl: tablaQuesosFoodImg,
    servingTemperature: '16 °C a 18 °C',
    glassware: 'Copa Burdeos Gran Reserva',
    serviceTip: 'El maridaje de sobremesa por excelencia.',
    chemicalRationale:
      'La salinidad y firmeza de los quesos maduros suavizan los tintos con años de guarda (Blends Gran Reserva) y resaltan junto al carácter firme de un buen Naranjo.',
    affinities: [
      { id: 'blends-de-guarda', label: 'Blend Gran Reserva de Guarda' },
      { id: 'naranjos', label: 'Vinos Naranjos Macerados' },
    ],
    contrasts: [
      { id: 'cabernet-franc', label: 'Cabernet Franc de Terruño' },
    ],
    clashes: [
      { target: 'Tintos jóvenes ligeros', reason: 'la salinidad del queso curado arrasa con la fruta ligera del vino' },
      { target: 'Blancos jóvenes muy cítricos', reason: 'el choque ácido-salino genera sensación metálica' },
    ],
    witnessBottles: [
      { winery: 'Bodegas López', label: 'Montchenot Gran Reserva 15 Años', region: 'Maipú, Mendoza', vintage: '2008', catalogWineId: 119 },
    ],
  },
};

/**
 * Helpers y selectores en memoria
 */
export function getWineVariety(id?: string | null): WineVarietyEntry | undefined {
  if (!id) return undefined;
  return WINE_VARIETIES[id];
}

export function getDishPairing(id?: string | null): DishPairingEntry | undefined {
  if (!id) return undefined;
  return DISH_PAIRINGS[id];
}

export function getAllWineVarieties(): WineVarietyEntry[] {
  return Object.values(WINE_VARIETIES);
}

export function getAllDishPairings(): DishPairingEntry[] {
  return Object.values(DISH_PAIRINGS);
}

export function getFoodFamily(id?: string | null): FoodFamilyInfo | undefined {
  if (!id) return undefined;
  return FOOD_FAMILIES_MAP[id];
}

export function getDishesByFamily(familyId: FoodFamilyId): DishPairingEntry[] {
  return Object.values(DISH_PAIRINGS).filter((dish) => dish.familyId === familyId);
}

/**
 * Resuelve recomendaciones enriquecidas de afinidad con fallback automático
 */
export function getEnrichedAffinities(style: WineStyleProfile): EnrichedFoodRecommendation[] {
  if (style.enrichedAffinities && style.enrichedAffinities.length > 0) {
    return style.enrichedAffinities;
  }

  return style.affinities.map((link, idx) => {
    const dish = DISH_PAIRINGS[link.id];
    const isFeatured = idx === 0;

    let fallbackImage = LOCAL_FOOD_IMAGES.asadoTira;
    if (dish?.familyId === 'clasicos-urbanos') fallbackImage = LOCAL_FOOD_IMAGES.milanesaFrita;
    else if (dish?.familyId === 'pastas') fallbackImage = LOCAL_FOOD_IMAGES.pastas;
    else if (dish?.familyId === 'rio-y-mar') fallbackImage = LOCAL_FOOD_IMAGES.trucha;
    else if (dish?.familyId === 'ollas-y-guisos') fallbackImage = LOCAL_FOOD_IMAGES.locro;

    return {
      id: link.id,
      title: dish?.name ?? link.label,
      description:
        dish?.tagline ??
        dish?.chemicalRationale ??
        'Un plato que acompaña el ritmo y los sabores de este vino sin taparlo.',
      badge: isFeatured ? 'MARIDAJE PERFECTO' : undefined,
      imageUrl: dish?.foodImageUrl ?? fallbackImage,
      matchPercentage: isFeatured ? undefined : `Afinidad ${95 - idx * 3}%`,
      styleAnchor: link.styleAnchor,
      isFeatured,
    };
  });
}

/**
 * Resuelve recomendaciones enriquecidas de contraste con fallback automático
 */
export function getEnrichedContrasts(style: WineStyleProfile): EnrichedFoodRecommendation[] {
  if (style.enrichedContrasts && style.enrichedContrasts.length > 0) {
    return style.enrichedContrasts;
  }

  return style.contrasts.map((link, idx) => {
    const dish = DISH_PAIRINGS[link.id];
    const isFeatured = idx === 0;

    let fallbackImage = LOCAL_FOOD_IMAGES.milanesaFrita;
    if (dish?.familyId === 'fuegos') fallbackImage = LOCAL_FOOD_IMAGES.asadoTira;
    else if (dish?.familyId === 'pastas') fallbackImage = LOCAL_FOOD_IMAGES.pastas;
    else if (dish?.familyId === 'rio-y-mar') fallbackImage = LOCAL_FOOD_IMAGES.trucha;
    else if (dish?.familyId === 'ollas-y-guisos') fallbackImage = LOCAL_FOOD_IMAGES.locro;

    return {
      id: link.id,
      title: dish?.name ?? link.label,
      description:
        dish?.tagline ??
        dish?.chemicalRationale ??
        'Un plato que refresca la boca y equilibra el sabor del vino.',
      badge: isFeatured ? 'LIMPIEZA DE PALADAR' : undefined,
      imageUrl: dish?.foodImageUrl ?? fallbackImage,
      matchPercentage: isFeatured ? undefined : `Balance ${93 - idx * 2}%`,
      styleAnchor: link.styleAnchor,
      isFeatured,
    };
  });
}

const AFFINITY_SUMMARY_BY_STYLE: Record<string, string> = {
  'malbec:tradicional': 'Va excelente con carnes asadas, comidas con salsa y platos bien jugosos.',
  'malbec:altura': 'Ideal para cortes a la brasa con algo de grasa, pizzas al horno y achuras.',
  'cabernet-sauvignon:reserva': 'Acompaña muy bien carnes firmes, cordero y guisos con sabor intenso.',
  'cabernet-franc:terroir': 'Se luce con bifes jugosos, pastas con tuco, picadas y quesos duros.',
  'bonarda:fresco': 'Muy versátil para el día a día: pastas, pizzas caseras y milanesas.',
  'pinot-noir:patagonico': 'Ideal para pescados grasos como salmón o trucha, platos con hongos y carnes tiernas.',
  'syrah:especiado': 'Gran aliado de carnes condimentadas, choripán y cortes de cerdo a la brasa.',
  'merlot:sedoso': 'Acompaña con suavidad risottos, cerdo braseado y pastas rellenas.',
  'blends-de-guarda:gran-reserva': 'Pensado para ollas lentas, guisos completos y quesos bien estacionados.',
  'torrontes:calchaqui': 'Fresco y aromático: va muy bien con comida de mar, sushi y platos especiados.',
  'sauvignon-blanc:mineral': 'Ideal para pescados, mariscos, ceviches y comidas frescas con limón.',
  'chardonnay:inox': 'Ligero y limpio para sushi, pescados blancos a la plancha y arroces de mar.',
  'chardonnay:crianza': 'Por su textura cremosa, brilla con salmón, hongos y pastas con crema.',
  'rosados:gastronomico': 'Comodín de mesa: acompaña arroces, sushi y clásicos informales a la parrilla.',
  'naranjos:macerado': 'Con carácter firme para cortar la grasa de achuras doradas y quesos intensos.',
};

/**
 * Devuelve una leyenda breve y cotidiana de maridaje por afinidad adaptada a la cepa y estilo
 */
export function getAffinitySummary(wineId: string, style: WineStyleProfile): string {
  if (style.affinitySummary) {
    return style.affinitySummary;
  }

  return (
    AFFINITY_SUMMARY_BY_STYLE[`${wineId}:${style.styleId}`] ??
    'Platos con sabores e intensidad parecidos a los de esta cepa.'
  );
}

/**
 * Resuelve alertas de combinación enriquecidas con lenguaje cotidiano
 */
export function getEnrichedClashes(style: WineStyleProfile): EnrichedChemicalClash[] {
  if (style.enrichedClashes && style.enrichedClashes.length > 0) {
    return style.enrichedClashes;
  }

  return style.clashes.map((clash) => {
    let chemicalTitle = 'Choque de sabores';
    let suggestedWineId = 'torrontes';
    let suggestedWineLabel = 'Torrontés o Pinot Noir';

    const lowerTarget = clash.target.toLowerCase();
    const lowerReason = clash.reason.toLowerCase();

    if (
      lowerTarget.includes('pescado') ||
      lowerTarget.includes('sushi') ||
      lowerReason.includes('férric') ||
      lowerReason.includes('óxido')
    ) {
      chemicalTitle = 'Sabor metálico';
      suggestedWineId = 'pinot-noir';
      suggestedWineLabel = 'Pinot Noir de clima frío';
    } else if (
      lowerTarget.includes('cítric') ||
      lowerTarget.includes('ceviche') ||
      lowerReason.includes('ácid')
    ) {
      chemicalTitle = 'Se apaga la fruta';
      suggestedWineId = 'sauvignon-blanc';
      suggestedWineLabel = 'Sauvignon Blanc de altura';
    } else if (
      lowerTarget.includes('picante') ||
      lowerReason.includes('capsaicina') ||
      lowerReason.includes('ardor')
    ) {
      chemicalTitle = 'Aumenta el picor';
      suggestedWineId = 'torrontes';
      suggestedWineLabel = 'Torrontés o Blanco Dulce';
    } else if (lowerTarget.includes('dulce') || lowerReason.includes('azúcar')) {
      chemicalTitle = 'Demasiado dulzor';
      suggestedWineId = 'chardonnay';
      suggestedWineLabel = 'Espumante Brut Nature';
    }

    return {
      target: clash.target,
      chemicalTitle,
      reason: clash.reason,
      suggestedWineId,
      suggestedWineLabel,
    };
  });
}

