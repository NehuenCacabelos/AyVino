import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import { WineCard, WineDetailModal, CURATED_WINES } from '../features/wines';
import { getCatalogFeed } from '../features/dashboard/api/catalogApi';
import { getWineVintages } from '../features/winery/api/wineApi';
import { imageUrl } from '../lib/image';
import { useAuth } from '../features/auth';
import CommunityModal from '../components/community/CommunityModal';
import type { CatalogWineItemDto, CuratedWine } from '../types/wine';
import {
  Sparkles,
  ArrowDown,
  Heart,
  ShieldCheck,
  Wine,
  Users,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

/**
 * Landing Page Component
 * Página pública de bienvenida con estética editorial de cava oscura (carbón mate #0f0f11):
 * - Eliminación de clichés de IA y badges genéricos con animación.
 * - Eyebrows tipográficos planos en font-mono tracking amplio.
 * - Lenguaje cercano y directo para notas de cata y origen.
 * - Selección curada en tarjetas a dos columnas sin precios.
 */
function mapCatalogWineToCurated(item: CatalogWineItemDto): CuratedWine {
  const isOfficial = item.sourceType === 'Official';
  return {
    id: item.id,
    name: item.name,
    winery: item.wineryName || item.wineryNameText || 'Bodega Independiente',
    grape: item.varietal || 'Varietal',
    vintage: item.vintage ? String(item.vintage) : 'S/A',
    region: item.regionName || 'Argentina',
    rating: item.averageRating ?? null,
    reviewCount: item.reviewCount ?? 0,
    imageUrl:
      (item.imageId ? imageUrl(item.imageId, 'detail') : item.imageUrl) ?? undefined,
    sourceType: isOfficial ? 'Official' : 'Community',
    isOfficial,
    tastingNotes: item.description ?? undefined,
    longDescription: item.description ?? undefined,
  };
}

export default function Landing() {
  const [selectedWine, setSelectedWine] = useState<CuratedWine | null>(null);
  const [communityModalOpen, setCommunityModalOpen] = useState(false);
  const [featuredWines, setFeaturedWines] = useState<CuratedWine[]>(CURATED_WINES);
  const [feedSeed] = useState<string>(() => Math.random().toString(36).slice(2, 10));
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const controller = new AbortController();

    getCatalogFeed(
      { seed: feedSeed, pageNumber: 1, pageSize: 4, winesPerBlock: 4 },
      controller.signal,
    )
      .then((feed) => {
        if (controller.signal.aborted || !feed?.blocks?.length) return;

        // Priorizar variedad tomando 1 vino por bloque primero y luego completar hasta 4
        const picked: CatalogWineItemDto[] = [];
        const seenIds = new Set<number>();

        for (const block of feed.blocks) {
          const first = block.wines?.find((w) => !seenIds.has(w.id));
          if (first) {
            seenIds.add(first.id);
            picked.push(first);
          }
          if (picked.length === 4) break;
        }

        if (picked.length < 4) {
          for (const block of feed.blocks) {
            for (const w of block.wines ?? []) {
              if (!seenIds.has(w.id)) {
                seenIds.add(w.id);
                picked.push(w);
                if (picked.length === 4) break;
              }
            }
            if (picked.length === 4) break;
          }
        }

        if (picked.length > 0) {
          setFeaturedWines(picked.map(mapCatalogWineToCurated));
        }
      })
      .catch(() => {
        // Si falla o está offline, conserva CURATED_WINES como respaldo
      });

    return () => {
      controller.abort();
    };
  }, [feedSeed]);

  const handleSelectWine = (wine: CuratedWine) => {
    setSelectedWine(wine);

    // Enriquecer datos de cosecha (alcohol, temperatura, guarda) si es un vino real del catálogo
    if (wine.alcoholContent === undefined && wine.servingTemperature === undefined) {
      getWineVintages(wine.id)
        .then((vintages) => {
          if (!Array.isArray(vintages) || vintages.length === 0) return;
          const matching =
            vintages.find((v) => v.year != null && String(v.year) === wine.vintage) ??
            vintages[0];
          setSelectedWine((prev) => {
            if (!prev || prev.id !== wine.id) return prev;
            return {
              ...prev,
              alcoholContent: matching.alcoholContent ?? null,
              servingTemperature: matching.servingTemperature ?? null,
              aging: matching.agingAdvice ?? undefined,
            };
          });
        })
        .catch(() => {
          // No crítico: el modal ya muestra el resto de la ficha
        });
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-neutral-100 font-sans selection:bg-[#6b1d28] selection:text-white flex flex-col justify-between overflow-x-hidden">
      
      {/* 1. Navbar persistente en tema oscuro */}
      <Navbar />

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden min-h-screen flex flex-col justify-between pt-20 md:pt-24 pb-12 sm:pb-16 border-b border-zinc-800/60">
        
        {/* Textura de lienzo técnica (Dot Pattern sutil y atenuado al 7% con máscara elíptica) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_60%,transparent_100%)]"
        />

        {/* Refuerzo de iluminación enológica de fondo (Ambient Glow visible en z-0) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
        >
          {/* Halo borravino principal (centro superior) */}
          <div className="h-[450px] w-[700px] rounded-full bg-rose-700/25 blur-[120px] -translate-y-10" />
          {/* Halo cálido/ámbar de soporte */}
          <div className="absolute h-[300px] w-[450px] rounded-full bg-amber-600/20 blur-[90px] translate-y-8" />
        </div>

        {/* Contenido principal en capa frontal z-10 */}
        <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center justify-between flex-1 w-full px-4 sm:px-6">
          
          {/* Bloque superior/medio: Título principal y bajada */}
          <div className="flex flex-col items-center text-center my-auto pt-6 pb-8 w-full">
            <h1 className="w-full text-center text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tight text-zinc-100 leading-[1.1] mb-6 px-4">
              Descorchá nuevas historias,{' '}
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-rose-200 via-rose-300 to-amber-200">
                coleccioná cada copa.
              </span>
            </h1>
            {/* Bajada con centrado estricto */}
            <p className="w-full max-w-3xl mx-auto text-center text-neutral-400 text-base md:text-lg leading-relaxed text-balance px-4">
              Tu cava digital en un solo lugar: gestioná tu stock, calificá etiquetas, encontrá el maridaje perfecto y descubrí bodegas únicas.
            </p>
          </div>

          {/* Bloque inferior: Botones de acción y métricas */}
          <div className="w-full flex flex-col items-center mt-auto">
            {/* Botones de acción centrados */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-5 w-full px-4 mb-10 md:mb-14">
              <button
                type="button"
                onClick={() => scrollToSection('seleccion-curada')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#6e1a24] hover:bg-[#831823] text-zinc-100 border border-rose-800/40 rounded-xl px-6 py-3 text-sm font-medium shadow-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Explorar catálogo</span>
                <ArrowDown className="w-4 h-4 text-zinc-300" />
              </button>

              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-800/70 hover:bg-zinc-700/80 text-zinc-100 rounded-xl px-6 py-3 text-sm font-medium backdrop-blur-md transition-all cursor-pointer shadow-sm"
                >
                  <Wine className="w-4 h-4 text-rose-400" />
                  <span>Ir a mi Cava</span>
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800/80 text-zinc-300 rounded-xl px-6 py-3 text-sm font-medium backdrop-blur-md transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-zinc-400" />
                  <span>Crear cuenta gratis</span>
                </Link>
              )}
            </div>

            {/* Fila inferior de métricas centrada */}
            <div className="grid grid-cols-3 max-w-2xl mx-auto pt-8 border-t border-zinc-800/60 w-full px-4 text-center">
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-zinc-100">+1.400</p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mt-1">Etiquetas vivas</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-zinc-100">100%</p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mt-1">Reseñas honestas</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-semibold text-zinc-100">0 Fricción</p>
                <p className="text-xs text-zinc-500 uppercase tracking-wider mt-1">Cata abierta</p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Sección "Selección Curada" (Demo pública sin bloqueo y sin precios) */}
      <section id="seleccion-curada" className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Cabecera de la sección */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-neutral-100 mt-1">
              Selección Curada de la Semana
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base mt-2 max-w-xl font-sans">
              Explorá estas 4 etiquetas representativas con acceso directo a notas de cata, aromas, maridaje y origen.
            </p>
          </div>
        </div>

        {/* Grilla a dos columnas para escaneo horizontal rápido de tarjetas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuredWines.map((wine) => (
            <WineCard
              key={wine.id}
              wine={wine}
              onSelect={handleSelectWine}
            />
          ))}
        </div>

        {/* 4. Banner de acceso completo */}
        <div className="mt-16 sm:mt-20">
          <div className="relative overflow-hidden rounded-sm bg-[#141416] text-neutral-100 p-8 sm:p-12 border border-neutral-800">
            
            {/* Elemento de ambientación sutil de fondo */}
            <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-[#6b1d28]/10 blur-3xl pointer-events-none" />
            <div className="absolute -left-12 -bottom-12 w-64 h-64 rounded-full bg-neutral-800/20 blur-2xl pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              <div className="lg:col-span-8 space-y-4">
                
                <p className="font-mono text-[10px] tracking-[0.25em] uppercase text-neutral-400 font-medium">
                  Catálogo general completo
                </p>

                <h3 className="font-serif text-2xl sm:text-4xl font-semibold leading-tight text-neutral-100">
                  Desbloqueá más de 1.400 botellas, listas personalizadas y notas extendidas
                </h3>

                <p className="text-neutral-400 text-sm sm:text-base leading-relaxed max-w-2xl font-sans">
                  La selección semanal es solo el comienzo. Formá parte de AyVino para organizar tus copas,
                  puntuar etiquetas comunitarias y acceder a los filtros de suelo, altitud y guarda.
                </p>

                {/* Lista de beneficios destacados */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-neutral-300 font-sans">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Listas fijas: "Favoritos" y "Por Probar"</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-neutral-300 font-sans">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Carga comunitaria de botellas por foto</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-neutral-300 font-sans">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Filtros avanzados por altitud y región</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-neutral-300 font-sans">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Catálogo oficial unificado de bodegas</span>
                  </div>
                </div>

              </div>

              {/* Botón CTA del Banner */}
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 justify-center">
                <Link
                  to="/register"
                  className="w-full py-3 px-6 rounded-sm bg-[#6b1d28] hover:bg-[#7e2432] text-white font-semibold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Crear Cuenta Gratuita</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </Link>
                <Link
                  to="/login"
                  className="w-full py-3 px-6 rounded-sm bg-transparent border border-neutral-700 hover:border-neutral-500 text-neutral-300 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors text-center cursor-pointer"
                >
                  ¿Ya tenés perfil? Iniciar Sesión
                </Link>
              </div>

            </div>

          </div>
        </div>

      </section>

      {/* 5. Sección Filosofía & Comunidad */}
      <section id="filosofia" className="py-16 sm:py-20 bg-[#121214] border-y border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <p className="font-mono text-[10px] tracking-[0.25em] uppercase text-neutral-400 font-medium">
              Nuestra filosofía
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-neutral-100">
              El vino no es un examen, es una conversación
            </h2>
            <p className="text-neutral-400 text-sm sm:text-base leading-relaxed font-sans">
              Creemos en una plataforma donde las bodegas artesanales y las grandes etiquetas conviven
              con el paladar honesto de las personas. Sin esnobismos técnicos ni puntajes comprados:
              cada botella cuenta la verdad de la tierra que la vio nacer.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-[#141416] rounded-sm border border-neutral-800 space-y-3">
              <div className="w-10 h-10 rounded-sm bg-neutral-900 border border-neutral-800 text-neutral-300 flex items-center justify-center">
                <Users className="w-5 h-5 text-neutral-300" />
              </div>
              <h4 className="font-serif text-lg font-semibold text-neutral-100">Comunidad Viva</h4>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed font-sans">
                Si tomás una botella no registrada en nuestro catálogo, podés subirla vos mismo.
                La catalogación pertenece a quienes disfrutan cada copa.
              </p>
            </div>

            <div className="p-6 bg-[#141416] rounded-sm border border-neutral-800 space-y-3">
              <div className="w-10 h-10 rounded-sm bg-neutral-900 border border-neutral-800 text-neutral-300 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-neutral-300" />
              </div>
              <h4 className="font-serif text-lg font-semibold text-neutral-100">Bodegas Verificadas</h4>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed font-sans">
                Distingue fácilmente entre fichas oficiales de bodega y opiniones de usuarios.
                Transparencia total en el origen de cada dato.
              </p>
            </div>

            <div className="p-6 bg-[#141416] rounded-sm border border-neutral-800 space-y-3">
              <div className="w-10 h-10 rounded-sm bg-neutral-900 border border-neutral-800 text-neutral-300 flex items-center justify-center">
                <Heart className="w-5 h-5 text-neutral-300" />
              </div>
              <h4 className="font-serif text-lg font-semibold text-neutral-100">Tus Colecciones</h4>
              <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed font-sans">
                Guardá en "Favoritos" o recordá aquellas botellas anotadas en "Por Probar"
                para tu próxima visita a una vinoteca o cena especial.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5.5 Espacio Editorial para Bodegas y Productores */}
      <section className="relative overflow-hidden bg-[#0c0c0e] border-b border-neutral-800/80 py-16 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-[0.04] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[500px] h-64 rounded-full bg-[#6e1a24]/10 blur-[90px]"
        />

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-white/5 bg-[#121115] px-6 py-10 sm:px-12 sm:py-12 text-center shadow-lg">
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-neutral-400 font-medium block">
              Espacio para Bodegas y Productores
            </span>

            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-neutral-100 tracking-tight mt-3">
              ¿Tenés una bodega o producís vinos en Argentina?
            </h3>

            <p className="text-neutral-400 text-xs sm:text-sm font-sans max-w-xl mx-auto leading-relaxed mt-3">
              Certificá tus cosechas oficiales con datos enológicos precisos, reclamá las botellas que la comunidad ya disfruta y conectá directamente con sommeliers y aficionados.
            </p>

            {/* Acciones centradas con separación vertical cuidada */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3.5">
              <Link
                to="/bodegas/registro"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#6e1a24] hover:bg-[#85222e] text-zinc-100 border border-rose-800/40 px-7 py-3 text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] shadow-md cursor-pointer"
              >
                <span>Registrar mi bodega</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <Link
                to="/login"
                className="text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white transition-colors cursor-pointer py-1"
              >
                ¿Ya tenés cuenta? Ingresar
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Footer Minimalista Editorial */}
      <footer id="comunidad" className="border-t border-neutral-800 bg-[#0c0c0e] py-10 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900 text-neutral-300">
                <Wine className="h-3.5 w-3.5 text-neutral-300" />
              </div>
              <span className="font-serif text-xl font-semibold tracking-tight text-neutral-200">
                AyVino
              </span>
              <span className="text-xs text-neutral-500 font-mono ml-2">
                © {new Date().getFullYear()} — Catálogo colaborativo de vinos.
              </span>
            </div>

            <div className="flex items-center gap-6 text-xs font-mono uppercase tracking-wider text-neutral-400">
              <a href="#seleccion-curada" className="hover:text-neutral-100 transition-colors">
                Destacados
              </a>
              <a href="#filosofia" className="hover:text-neutral-100 transition-colors">
                Filosofía
              </a>
              <button
                type="button"
                onClick={() => setCommunityModalOpen(true)}
                className="hover:text-neutral-100 transition-colors cursor-pointer"
              >
                Comunidad
              </button>
              <Link
                to="/login"
                className="hover:text-neutral-100 transition-colors cursor-pointer"
              >
                Acceso Miembros
              </Link>
            </div>

          </div>

          <div className="mt-8 pt-6 border-t border-neutral-800 text-center">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-neutral-500">
              Beber con moderación · Prohibida su venta a menores de 18 años · AyVino promueve la cultura enológica responsable.
            </p>
          </div>
        </div>
      </footer>

      {/* Modal de Ficha de Cata Completa a 2 Columnas (Sin bloqueo) */}
      <WineDetailModal
        wine={selectedWine}
        onClose={() => setSelectedWine(null)}
      />

      {/* Modal de Próximamente para Comunidad */}
      <CommunityModal
        isOpen={communityModalOpen}
        onClose={() => setCommunityModalOpen(false)}
      />

    </div>
  );
}
