import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { SectorsPage } from './pages/SectorsPage';
import { SectorDetailPage } from './pages/SectorDetailPage';
import { TopicInfoPage } from './pages/TopicInfoPage';
import { EconomyPage } from './pages/EconomyPage';
import { DemographyPage } from './pages/DemographyPage';
import { ZonesPage } from './pages/ZonesPage';
import { Strategy2030Page } from './pages/Strategy2030Page';
import { WhyMirzaobodPage } from './pages/WhyMirzaobodPage';
import { EnterprisesPage } from './pages/EnterprisesPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { LandPlotsPage } from './pages/LandPlotsPage';
import { BuildingsPage } from './pages/BuildingsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { IncentivesPage } from './pages/IncentivesPage';
import { LocalDemandPage } from './pages/LocalDemandPage';
import { SuccessfulProjectsPage } from './pages/SuccessfulProjectsPage';
import { AIConsultantPage } from './pages/AIConsultantPage';
import { PassportPage } from './pages/PassportPage';
import { ContactPage } from './pages/ContactPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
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
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
