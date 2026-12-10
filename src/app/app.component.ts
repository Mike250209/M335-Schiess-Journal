import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { EinstellungenService } from './services/einstellungen.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private readonly einstellungen = inject(EinstellungenService);

  constructor() {
    void this.einstellungen.laden();
  }
}
