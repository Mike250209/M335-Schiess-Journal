import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { EinstellungenService } from './services/einstellungen.service';
import { OfflineService } from './services/offline.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private readonly einstellungen = inject(EinstellungenService);
  private readonly offline = inject(OfflineService);

  constructor() {
    void this.einstellungen.laden();
    void this.offline.starten();
  }
}
