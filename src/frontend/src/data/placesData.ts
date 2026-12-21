import authVineyardImg from '../assets/places/auth-vineyard.webp';
import cafayateSaltaImg from '../assets/places/Cafayate-salta.jpg';
import lujanDeCuyoImg from '../assets/places/Lujan-de-cuyo.jpg';
import mendozaImg from '../assets/places/Mendoza.jpg';
import mendozaCordilleraImg from '../assets/places/Mendoza2.jpg';
import sanRafaelMendozaImg from '../assets/places/SanRafael-mendoza.jpg';

export interface AuthPlacePhoto {
  id: string;
  src: string;
  alt: string;
  label: string;
}

export const AUTH_PLACES: readonly AuthPlacePhoto[] = [
  {
    id: 'valle-de-uco',
    src: authVineyardImg,
    alt: 'Viñedos y cordillera en Valle de Uco, Mendoza',
    label: 'VALLE DE UCO · MENDOZA',
  },
  {
    id: 'cafayate-salta',
    src: cafayateSaltaImg,
    alt: 'Viñedos de altura y cerros en Cafayate, Salta',
    label: 'CAFAYATE · SALTA',
  },
  {
    id: 'lujan-de-cuyo',
    src: lujanDeCuyoImg,
    alt: 'Viñedos y bodegas de Luján de Cuyo, Mendoza',
    label: 'LUJÁN DE CUYO · MENDOZA',
  },
  {
    id: 'mendoza-terruno',
    src: mendozaImg,
    alt: 'Paisaje vitivinícola de Mendoza, Argentina',
    label: 'MENDOZA · ARGENTINA',
  },
  {
    id: 'mendoza-cordillera',
    src: mendozaCordilleraImg,
    alt: 'Viñedos al pie de la Cordillera de los Andes, Mendoza',
    label: 'CORDILLERA DE LOS ANDES · MENDOZA',
  },
  {
    id: 'san-rafael-mendoza',
    src: sanRafaelMendozaImg,
    alt: 'Viñedos y oasis sur en San Rafael, Mendoza',
    label: 'SAN RAFAEL · MENDOZA',
  },
];

/**
 * Selecciona una fotografía aleatoria de las regiones vitivinícolas argentinas.
 */
export function getRandomAuthPlace(): AuthPlacePhoto {
  const index = Math.floor(Math.random() * AUTH_PLACES.length);
  return AUTH_PLACES[index] ?? AUTH_PLACES[0];
}
