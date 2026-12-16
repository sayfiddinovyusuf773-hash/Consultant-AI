import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';

const SectorsPage = lazy(() => import('./pages/SectorsPage').then((m) => ({ default: m.SectorsPage })));
const SectorDetailPage = lazy(() =>
  import('./pages/SectorDetailPage').then((m) => ({ default: m.SectorDetailPage }))
);
const TopicInfoPage = lazy(() =>
  import('./pages/TopicInfoPage').then((m) => ({ default: m.TopicInfoPage }))
);
const EconomyPage = lazy(() => import('./pages/EconomyPage').then((m) => ({ default: m.EconomyPage })));
const DemographyPage = lazy(() =>
  import('./pages/DemographyPage').then((m) => ({ default: m.DemographyPage }))
);
const ZonesPage = lazy(() => import('./pages/ZonesPage').then((m) => ({ default: m.ZonesPage })));
const Strategy2030Page = lazy(() =>
  import('./pages/Strategy2030Page').then((m) => ({ default: m.Strategy2030Page }))
);
const WhyMirzaobodPage = lazy(() =>
  import('./pages/WhyMirzaobodPage').then((m) => ({ default: m.WhyMirzaobodPage }))
);
const EnterprisesPage = lazy(() =>
  import('./pages/EnterprisesPage').then((m) => ({ default: m.EnterprisesPage }))
);
const OpportunitiesPage = lazy(() =>
  import('./pages/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage }))
);
const LandPlotsPage = lazy(() =>
  import('./pages/LandPlotsPage').then((m) => ({ default: m.LandPlotsPage }))
);
const BuildingsPage = lazy(() =>
  import('./pages/BuildingsPage').then((m) => ({ default: m.BuildingsPage }))
);
const ResourcesPage = lazy(() =>
  import('./pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage }))
);
const IncentivesPage = lazy(() =>
  import('./pages/IncentivesPage').then((m) => ({ default: m.IncentivesPage }))
);
const LocalDemandPage = lazy(() =>
  import('./pages/LocalDemandPage').then((m) => ({ default: m.LocalDemandPage }))
);
const SuccessfulProjectsPage = lazy(() =>
  import('./pages/SuccessfulProjectsPage').then((m) => ({ default: m.SuccessfulProjectsPage }))
);
const AIConsultantPage = lazy(() =>
  import('./pages/AIConsultantPage').then((m) => ({ default: m.AIConsultantPage }))
);
const PassportPage = lazy(() => import('./pages/PassportPage').then((m) => ({ default: m.PassportPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

const RouteFallback: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
  </div>
);

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/sectors" element={<SectorsPage />} />
              <Route path="/sectors/:slug" element={<SectorDetailPage />} />
              <Route path="/economy" element={<EconomyPage />} />
              <Route path="/demography" element={<DemographyPage />} />
              <Route path="/zones" element={<ZonesPage />} />
              <Route path="/strategy-2030" element={<Strategy2030Page />} />
              <Route path="/why-mirzaobod" element={<WhyMirzaobodPage />} />
              <Route path="/enterprises" element={<EnterprisesPage />} />
              <Route path="/info/:topic" element={<TopicInfoPage />} />
              <Route path="/opportunities" element={<OpportunitiesPage />} />
              <Route path="/land-plots" element={<LandPlotsPage />} />
              <Route path="/buildings" element={<BuildingsPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/incentives" element={<IncentivesPage />} />
              <Route path="/local-demand" element={<LocalDemandPage />} />
              <Route path="/successful-projects" element={<SuccessfulProjectsPage />} />
              <Route path="/ai-consultant" element={<AIConsultantPage />} />
              <Route path="/passport" element={<PassportPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
