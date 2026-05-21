import { Routes } from '@angular/router';
import { EvolutionCoreComponent } from './pages/evolution-core/evolution-core.component';
import { DailyProtocolsComponent } from './pages/daily-protocols/daily-protocols.component';
import { NeuralInsightsComponent } from './pages/neural-insights/neural-insights.component';
import { IdentityMatrixComponent } from './pages/identity-matrix/identity-matrix.component';
import { BreachProtocolComponent } from './pages/breach-protocol/breach-protocol.component';
import { AugmentationBayComponent } from './pages/augmentation-bay/augmentation-bay.component';
import { FocusComponent } from './pages/focus/focus.component';
import { CipherComponent } from './pages/cipher/cipher.component';

export const routes: Routes = [
  { path: '', redirectTo: 'core', pathMatch: 'full' },
  { path: 'core', component: EvolutionCoreComponent },
  { path: 'protocols', component: DailyProtocolsComponent },
  { path: 'insights', component: NeuralInsightsComponent },
  { path: 'matrix', component: IdentityMatrixComponent },
  { path: 'breach', component: BreachProtocolComponent },
  { path: 'augmentations', component: AugmentationBayComponent },
  { path: 'focus', component: FocusComponent },
  { path: 'games', component: CipherComponent },
];
