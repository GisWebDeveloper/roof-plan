import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';

import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormsModule } from '@angular/forms';
import { ProjectItem, ProjectService } from '../../../services/project.service';

import Map from 'ol/Map';
import View from 'ol/View';
import { Projection, addProjection } from 'ol/proj';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Fill, Stroke, Style, Text } from 'ol/style';
import type { StyleLike } from 'ol/style/Style';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';
import Point from 'ol/geom/Point';
import { unByKey } from 'ol/Observable';

/** Side ID → color (template-1: L, A, B). */
const SIDE_COLORS: Record<string, string> = {
  'side-l': '#6A1B9A',
  'side-a': '#2E7D32',
  'side-b': '#EF6C00'
};

/** Fallback palette when geometry has no properties.side (per-item). */
const ITEM_COLORS = ['#1e40af', '#059669', '#dc2626', '#7c3aed', '#0d9488', '#ea580c'];

@Component({
  selector: 'app-project-editor',
  standalone: true,
  imports: [RouterModule, TranslateModule, FormsModule],
  templateUrl: './project-editor.component.html',
  styleUrl: './project-editor.component.scss'
})
export class ProjectEditorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl', { static: true }) mapEl!: ElementRef<HTMLDivElement>;

  projectId: number | null = null;
  projectName: string = '';
  private map?: Map;
  private vectorSource?: VectorSource;
  private axisSource?: VectorSource;
  private axisLayer?: VectorLayer<VectorSource>;
  private gridSource?: VectorSource;
  private gridLayer?: VectorLayer<VectorSource>;
  private axisListenerKey?: any;
  private gridListenerKey?: any;

  sidebarVisible = true;
  items: ProjectItem[] = [];
  itemsLoading = false;
  selectedItemId: number | null = null;
  editingItemId: number | null = null;
  editingItemName = '';
  savingItem = false;
  saving = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private translate: TranslateService,
    private projectService: ProjectService,
    private cdr: ChangeDetectorRef
  ) {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = idParam ? Number(idParam) : NaN;
    this.projectId = Number.isFinite(id) ? id : null;
  }

  ngAfterViewInit(): void {
    // "Zero" projection in meters with specified extents
    const extent: [number, number, number, number] = [-1, -1, 100, 100];
    const projection = new Projection({
      code: 'ZERO',
      units: 'm',
      extent
    });
    addProjection(projection);

    this.vectorSource = new VectorSource();
    const itemsStyleFn: StyleLike = (feature) => {
      if (feature?.get('type') === 'label') {
        const lab = feature?.get('label') as string;
        const side = lab === 'A' ? 'side-a' : lab === 'B' ? 'side-b' : 'side-l';
        const color = SIDE_COLORS[side] ?? '#111';
        return new Style({
          geometry: feature?.getGeometry() as Point,
          text: new Text({
            text: lab,
            font: 'bold 14px sans-serif',
            fill: new Fill({ color }),
            stroke: new Stroke({ color: '#fff', width: 2 }),
            overflow: true
          })
        });
      }

      const props = feature?.get('properties') as { side?: string; length?: number } | undefined;
      const side = props?.side;
      const itemIndex = feature?.get('itemIndex') as number | undefined;
      const color = side && SIDE_COLORS[side]
        ? SIDE_COLORS[side]
        : ITEM_COLORS[typeof itemIndex === 'number' ? itemIndex % ITEM_COLORS.length : 0];
      const strokeStyle = new Style({ stroke: new Stroke({ color, width: 2 }) });

      const geom = feature?.getGeometry() as LineString | undefined;
      const len = props?.length;
      const showLength = typeof len === 'number' && !Number.isNaN(len) && geom?.getType() === 'LineString';
      if (!showLength) return strokeStyle;

      const coords = geom.getCoordinates();
      if (coords.length < 2) return strokeStyle;
      const midIdx = Math.floor((coords.length - 1) / 2);
      const mid = coords[midIdx];
      const midNext = coords[midIdx + 1];
      const midPoint = midNext
        ? [(mid[0] + midNext[0]) / 2, (mid[1] + midNext[1]) / 2] as [number, number]
        : mid;

      const label = Number.isInteger(len) ? `${len} m` : `${len.toFixed(1)} m`;
      const textStyle = new Style({
        geometry: new Point(midPoint),
        text: new Text({
          text: label,
          font: 'bold 12px sans-serif',
          fill: new Fill({ color: '#111' }),
          stroke: new Stroke({ color: '#fff', width: 3 }),
          overflow: true,
          offsetY: -8
        })
      });
      return [strokeStyle, textStyle];
    };
    const vectorLayer = new VectorLayer({
      source: this.vectorSource,
      style: itemsStyleFn
    });

    // Custom grid layer instead of Graticule (Graticule doesn't work with custom projections)
    this.gridSource = new VectorSource();
    this.gridLayer = new VectorLayer({
      source: this.gridSource,
      style: new Style({
        stroke: new Stroke({
          color: 'rgba(0, 0, 0, 0.3)',
          width: 1,
          lineDash: [2, 2]
        })
      })
    });

    // ---- Axis layer (X/Y) ----
    // Source - https://stackoverflow.com/a
    // Posted by Jose Hermosilla Rodrigo
    // Retrieved 2026-01-20, License - CC BY-SA 4.0
    const xAxisStyle = new Style({
      stroke: new Stroke({ color: 'red', width: 2 })
    });
    const yAxisStyle = new Style({
      stroke: new Stroke({ color: 'green', width: 2 })
    });

    this.axisSource = new VectorSource();
    this.axisLayer = new VectorLayer({ source: this.axisSource });
    this.axisLayer.setStyle((feature) => (feature.get('axis') === 'x' ? xAxisStyle : yAxisStyle));

    this.map = new Map({
      target: this.mapEl.nativeElement,
      layers: [this.gridLayer, this.axisLayer, vectorLayer],
      view: new View({
        projection,
        center: [0, 0],
        zoom: 2,
        extent
      })
    });

    this.drawAxis();
    this.drawGrid();
    this.loadProject();
    // Load items immediately, and retry if needed
    this.loadItems();
  }

  loadProject(): void {
    if (!this.projectId) return;
    this.projectService.getProject(this.projectId).subscribe({
      next: (project) => {
        this.projectName = project.name;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading project:', error);
      }
    });
  }

  toggleSidebar(): void {
    this.sidebarVisible = !this.sidebarVisible;
  }

  saveProject(): void {
    if (!this.projectId) return;
    if (this.saving) return;

    this.saving = true;
    // Save all items
    const savePromises = this.items.map(item => {
      return this.projectService.updateProjectItem(this.projectId!, item.id, {
        name: item.name,
        data: item.data ?? undefined
      }).toPromise();
    });

    Promise.all(savePromises).then(() => {
      this.saving = false;
      alert(this.translate.instant('projects.editor.saved') || 'Проект сохранен');
    }).catch((error) => {
      console.error('Error saving project:', error);
      this.saving = false;
      alert(this.translate.instant('errors.failedSaveProject') || 'Не удалось сохранить проект');
    });
  }

  ngOnDestroy(): void {
    this.removeAxis();
    this.removeGrid();
    this.map?.setTarget(undefined);
    this.map = undefined;
  }

  goBack(): void {
    this.router.navigate(['/projects']);
  }

  private removeAxis(): void {
    if (this.axisSource) this.axisSource.clear();
    if (this.axisListenerKey && this.map) {
      unByKey(this.axisListenerKey);
    }
    this.axisListenerKey = null;
  }

  private removeGrid(): void {
    if (this.gridSource) this.gridSource.clear();
    if (this.gridListenerKey && this.map) {
      unByKey(this.gridListenerKey);
    }
    this.gridListenerKey = null;
  }

  private drawAxis(): void {
    if (!this.map || !this.axisSource) return;
    const view = this.map.getView();

    const draw = () => {
      if (!this.map || !this.axisSource) return;
      this.axisSource.clear();

      const [xmin, ymin, xmax, ymax] = view.calculateExtent(this.map.getSize());

      // In ZERO projection, axes are at x=0 and y=0 (world coordinates)
      const axisX = new LineString([[xmin, 0], [xmax, 0]]);
      const axisY = new LineString([[0, ymin], [0, ymax]]);

      const featureX = new Feature({ geometry: axisX });
      featureX.set('axis', 'x');
      const featureY = new Feature({ geometry: axisY });
      featureY.set('axis', 'y');

      this.axisSource.addFeatures([featureX, featureY]);
    };

    this.axisListenerKey = view.on('change', draw);
    draw();
  }

  private drawGrid(): void {
    if (!this.map || !this.gridSource) return;
    const view = this.map.getView();

    const draw = () => {
      if (!this.map || !this.gridSource) return;
      this.gridSource.clear();

      const [xmin, ymin, xmax, ymax] = view.calculateExtent(this.map.getSize());
      
      // Grid spacing (adjust as needed)
      const gridSpacing = 10;

      // Vertical grid lines
      for (let x = Math.floor(xmin / gridSpacing) * gridSpacing; x <= xmax; x += gridSpacing) {
        if (Math.abs(x) < 0.01) continue; // Skip axis line
        const line = new LineString([[x, ymin], [x, ymax]]);
        const feature = new Feature({ geometry: line });
        this.gridSource.addFeature(feature);
      }

      // Horizontal grid lines
      for (let y = Math.floor(ymin / gridSpacing) * gridSpacing; y <= ymax; y += gridSpacing) {
        if (Math.abs(y) < 0.01) continue; // Skip axis line
        const line = new LineString([[xmin, y], [xmax, y]]);
        const feature = new Feature({ geometry: line });
        this.gridSource.addFeature(feature);
      }
    };

    this.gridListenerKey = view.on('change', draw);
    draw();
  }

  private loadItems(): void {
    if (!this.projectId) return;
    this.itemsLoading = true;
    this.cdr.detectChanges();
    
    this.projectService.getProjectItemsPage(this.projectId, 0, 1000).subscribe({
      next: (res) => {
        this.items = res.content ?? [];
        this.itemsLoading = false;
        this.cdr.detectChanges();
        this.renderItemsOnMap();
      },
      error: (error) => {
        console.error('Error loading project items:', error);
        this.itemsLoading = false;
        this.cdr.detectChanges();
        // Retry after a short delay if items are not loaded
        setTimeout(() => {
          if (this.projectId && this.items.length === 0) {
            console.log('Retrying to load items...');
            this.loadItems();
          }
        }, 1000);
      }
    });
  }

  selectItem(itemId: number): void {
    this.selectedItemId = itemId;
  }

  /**
   * Parse item.data (GeometryCollection JSON) into OpenLayers Features.
   * @param itemIndex Used for per-item color when geometry has no properties.side.
   */
  private parseItemGeomToFeatures(item: ProjectItem, itemIndex: number): Feature<import('ol/geom/Geometry').default>[] {
    const raw = item.data ?? '{}';
    let geom: { type?: string; geometries?: Array<{ type?: string; coordinates?: number[][]; properties?: Record<string, unknown> }> };
    try {
      geom = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch {
      return [];
    }
    if (geom?.type !== 'GeometryCollection' || !Array.isArray(geom.geometries)) {
      return [];
    }
    const features: Feature<import('ol/geom/Geometry').default>[] = [];
    for (const g of geom.geometries) {
      if (g?.type === 'LineString' && Array.isArray(g.coordinates) && g.coordinates.length >= 2) {
        const line = new LineString(g.coordinates);
        const f = new Feature({ geometry: line });
        f.set('itemId', item.id);
        f.set('itemName', item.name);
        f.set('itemIndex', itemIndex);
        if (g.properties) f.set('properties', g.properties);
        features.push(f);
      }
    }
    return features;
  }

  /**
   * Draw all items' geometries on the map (vectorSource).
   * If template-1 (side-l, side-a, side-b): add labels A (ustinde), B (astynda), L.
   */
  private renderItemsOnMap(): void {
    if (!this.vectorSource || !this.map) return;
    this.vectorSource.clear();
    const allFeatures: Feature<import('ol/geom/Geometry').default>[] = [];
    this.items.forEach((item, idx) => {
      allFeatures.push(...this.parseItemGeomToFeatures(item, idx));
    });

    const sides: Record<string, number> = {};
    for (const f of allFeatures) {
      const p = f.get('properties') as { side?: string; length?: number } | undefined;
      if (p?.side && typeof p.length === 'number') sides[p.side] = p.length;
    }
    const L = sides['side-l'] ?? 0;
    const A = sides['side-a'] ?? 0;
    const B = sides['side-b'] ?? 0;
    if (L > 0 && A >= 0 && B >= 0) {
      const labA = new Feature({ geometry: new Point([L / 2, A / 2]) });
      labA.set('type', 'label');
      labA.set('label', 'A');
      const labB = new Feature({ geometry: new Point([L / 2, A + B / 2]) });
      labB.set('type', 'label');
      labB.set('label', 'B');
      const labL = new Feature({ geometry: new Point([L / 2, -1]) });
      labL.set('type', 'label');
      labL.set('label', 'L');
      allFeatures.push(labA, labB, labL);
    }

    if (allFeatures.length > 0) {
      this.vectorSource.addFeatures(allFeatures);
      const ext = this.vectorSource.getExtent();
      if (ext.every(Number.isFinite)) {
        this.map.getView().fit(ext, { padding: [24, 24, 24, 24], maxZoom: 16 });
      }
    }
  }

  createItem(): void {
    if (!this.projectId) return;
    const name = prompt(this.translate.instant('projects.items.enterName'));
    if (!name || !name.trim()) return;

    this.projectService.createProjectItem(this.projectId, { name: name.trim(), data: null as any }).subscribe({
      next: (created) => {
        this.items = [created, ...this.items];
        this.selectedItemId = created.id;
      },
      error: (error) => {
        console.error('Error creating project item:', error);
        alert(this.translate.instant('errors.failedCreateProjectItem') || 'Не удалось создать элемент проекта');
      }
    });
  }

  startItemEdit(item: ProjectItem): void {
    this.editingItemId = item.id;
    this.editingItemName = item.name ?? '';
  }

  cancelItemEdit(): void {
    this.editingItemId = null;
    this.editingItemName = '';
    this.savingItem = false;
  }

  saveItemName(item: ProjectItem): void {
    if (!this.projectId) return;
    if (this.savingItem) return;

    const name = (this.editingItemName || '').trim();
    if (!name) return;

    this.savingItem = true;
    this.projectService.updateProjectItem(this.projectId, item.id, { name, data: item.data ?? undefined }).subscribe({
      next: (updated) => {
        item.name = updated.name;
        this.cancelItemEdit();
      },
      error: (error) => {
        console.error('Error updating project item:', error);
        this.savingItem = false;
        alert(this.translate.instant('errors.failedUpdateProjectItem') || 'Не удалось обновить элемент проекта');
      }
    });
  }
}
