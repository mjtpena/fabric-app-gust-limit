import { Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { AnemometerPage } from './pages/AnemometerPage';
import { HomePage } from './pages/HomePage';
import { PennantWallPage } from './pages/PennantWallPage';
import { RiggingSheetPage } from './pages/RiggingSheetPage';
import { StrikeCallPage } from './pages/StrikeCallPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/anemometer" element={<AnemometerPage />} />
      <Route path="/rigging" element={<RiggingSheetPage />} />
      <Route path="/strike" element={<StrikeCallPage />} />
      <Route path="/pennant" element={<PennantWallPage />} />
      <Route path="/about" element={<AboutPage />} />
    </Routes>
  );
}
