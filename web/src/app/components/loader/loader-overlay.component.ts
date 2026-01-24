import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { LoaderService } from '../../services/loader.service';

@Component({
  selector: 'app-loader-overlay',
  standalone: true,
  imports: [TranslateModule],
  templateUrl: './loader-overlay.component.html',
  styleUrl: './loader-overlay.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoaderOverlayComponent {
  readonly loaderService = inject(LoaderService);
}
