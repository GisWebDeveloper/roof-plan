import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener, AfterViewInit, inject, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../services/auth.service';
import { UserStore } from '../../services/user.store';
import { UserService, User } from '../../services/user.service';
import Map from 'ol/Map';
import View from 'ol/View';
import { Projection, addProjection } from 'ol/proj';
import { getCenter } from 'ol/extent';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Draw, Modify, Select } from 'ol/interaction';
import { Style, Stroke, Fill, Circle } from 'ol/style';
import { Feature } from 'ol';
import { Polygon, Point, LineString } from 'ol/geom';
import { Coordinate } from 'ol/coordinate';

interface ShapePoint {
  x: number;
  y: number;
}

interface Shape {
  id: string;
  type: 'polygon' | 'square';
  points: ShapePoint[];
  color: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslateModule, FormsModule],
  template: `
    <div class="min-h-screen flex flex-col">
      <header class="bg-slate-900 text-white border-b border-slate-800">
        <div class="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="h-10 w-10 bg-white/10 flex items-center justify-center font-bold text-lg border border-white/20">S</div>
            <div>
              <h1 class="text-xl font-semibold tracking-wide">Shatyr</h1>
              <p class="text-xs text-white/70 mt-0.5">{{ 'home.tagline' | translate }}</p>
            </div>
          </div>
          
          <nav class="flex items-center gap-4">
            @if (!isAuthenticated()) {
              <div class="flex items-center gap-3">
                <select 
                  class="bg-white/5 border border-white/30 px-2 py-1.5 text-sm" 
                  [value]="currentLang" 
                  (change)="setLang($any($event.target).value)">
                  <option value="ru">RU</option>
                  <option value="kk">KK</option>
                </select>
                <a 
                  routerLink="/login" 
                  class="bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium transition-colors border border-blue-700">
                  {{ 'home.login' | translate }}
                </a>
              </div>
            }

            @if (isAuthenticated()) {
              <div class="flex items-center gap-3">
              <a 
                routerLink="/dashboard" 
                class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
                {{ 'nav.dashboard' | translate }}
              </a>
              @if (isOwnerOrAdmin()) {
                <a 
                  routerLink="/users" 
                  class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
                  {{ 'nav.users' | translate }}
                </a>
              }
              @if (isAdmin()) {
                <a 
                  routerLink="/companies" 
                  class="px-3 py-2 text-sm hover:bg-white/10 transition-colors border border-transparent hover:border-white/20">
                  {{ 'nav.companies' | translate }}
                </a>
              }

              <div class="mx-2 h-6 w-px bg-white/20"></div>

              <select 
                class="bg-white/5 border border-white/30 px-2 py-1.5 text-sm" 
                [value]="currentLang" 
                (change)="setLang($any($event.target).value)">
                <option value="ru">RU</option>
                <option value="kk">KK</option>
              </select>

              <div class="mx-2 h-6 w-px bg-white/10"></div>

              @if (currentUser(); as user) {
                <span class="text-sm text-white/90 hidden sm:inline">
                  {{ user.name }}
                </span>
              }

              <button 
                (click)="logout()" 
                class="bg-white/10 hover:bg-white/15 border border-white/15 rounded px-3 py-2 text-sm transition-colors">
                {{ 'nav.logout' | translate }}
              </button>
              </div>
            }
          </nav>
        </div>
      </header>

      <main class="flex-1 flex flex-col bg-slate-50">
        <div class="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-4">
          <div class="flex items-center gap-2">
            <button 
              (click)="setTool('polygon')" 
              [class.bg-blue-600]="currentTool === 'polygon'"
              [class.bg-slate-200]="currentTool !== 'polygon'"
              [class.text-white]="currentTool === 'polygon'"
              [class.text-slate-700]="currentTool !== 'polygon'"
              class="px-4 py-2 rounded-md text-sm font-medium transition-colors">
              {{ 'editor.polygon' | translate }}
            </button>
            <button 
              (click)="setTool('square')" 
              [class.bg-blue-600]="currentTool === 'square'"
              [class.bg-slate-200]="currentTool !== 'square'"
              [class.text-white]="currentTool === 'square'"
              [class.text-slate-700]="currentTool !== 'square'"
              class="px-4 py-2 rounded-md text-sm font-medium transition-colors">
              {{ 'editor.square' | translate }}
            </button>
          </div>
          
          <div class="flex items-center gap-2">
            <label class="text-sm text-slate-600">{{ 'editor.color' | translate }}:</label>
            <input 
              type="color" 
              [(ngModel)]="currentColor" 
              class="w-10 h-8 rounded border border-slate-300 cursor-pointer">
          </div>

          <div class="flex-1"></div>

          <!-- Zoom controls -->
          <div class="flex items-center gap-2">
            <button 
              (click)="zoomOut()"
              class="px-3 py-2 bg-slate-200 hover:bg-slate-300 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              [disabled]="zoomLevel <= minZoom"
              title="{{ 'editor.zoomOut' | translate }}">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7"></path>
              </svg>
            </button>
            <span class="text-sm text-slate-600 min-w-[60px] text-center">
              {{ (zoomLevel * 100).toFixed(0) }}%
            </span>
            <button 
              (click)="zoomIn()"
              class="px-3 py-2 bg-slate-200 hover:bg-slate-300 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              [disabled]="zoomLevel >= maxZoom"
              title="{{ 'editor.zoomIn' | translate }}">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7"></path>
              </svg>
            </button>
            <button 
              (click)="resetZoom()"
              class="px-3 py-2 bg-slate-200 hover:bg-slate-300 rounded-md text-sm font-medium transition-colors"
              title="{{ 'editor.resetZoom' | translate }}">
              {{ 'editor.resetZoom' | translate }}
            </button>
          </div>

          <button 
            (click)="clearAll()" 
            class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-md text-sm font-medium transition-colors">
            {{ 'editor.clear' | translate }}
          </button>
        </div>

        <div class="flex-1 overflow-hidden relative flex" #editorContainer>
          <!-- Sidebar -->
          <div 
            class="bg-white border-r border-slate-200 transition-all duration-300 ease-in-out overflow-y-auto"
            [class.w-80]="sidebarOpen"
            [class.w-0]="!sidebarOpen"
            [class.overflow-hidden]="!sidebarOpen">
            @if (sidebarOpen) {
              <div class="p-4">
              <div class="flex items-center justify-between mb-4">
                <h3 class="text-lg font-semibold text-slate-900">{{ 'editor.shapes' | translate }}</h3>
                <button 
                  (click)="sidebarOpen = false"
                  class="text-slate-500 hover:text-slate-700">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                  </svg>
                </button>
              </div>

              <!-- Shapes list -->
              <div class="space-y-2 mb-6">
                @for (shape of shapes; track shape.id; let i = $index) {
                  <div 
                    (click)="selectShape(shape.id)"
                    [class.bg-blue-50]="selectedShapeId === shape.id"
                    [class.border-blue-500]="selectedShapeId === shape.id"
                    class="p-3 border border-slate-200 rounded-md cursor-pointer hover:bg-slate-50 transition-colors">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        <div 
                          class="w-4 h-4 rounded"
                          [style.background-color]="shape.color"></div>
                        <span class="text-sm font-medium text-slate-900">
                          {{ shape.type === 'polygon' ? ('editor.polygon' | translate) : ('editor.square' | translate) }} #{{ i + 1 }}
                        </span>
                      </div>
                      <button 
                        (click)="deleteShape(shape.id); $event.stopPropagation()"
                        class="text-red-500 hover:text-red-700 text-sm">
                        {{ 'common.delete' | translate }}
                      </button>
                    </div>
                    <div class="text-xs text-slate-500 mt-1">
                      {{ shape.points.length }} {{ shape.type === 'polygon' ? ('editor.vertices' | translate) : ('editor.corners' | translate) }}
                    </div>
                  </div>
                }
                @if (shapes.length === 0) {
                  <div class="text-sm text-slate-500 text-center py-4">
                    {{ 'editor.noShapes' | translate }}
                  </div>
                }
              </div>

              <!-- Selected shape properties -->
              @if (selectedShapeId) {
                <div class="border-t border-slate-200 pt-4">
                  <h4 class="text-sm font-semibold text-slate-900 mb-3">{{ 'editor.properties' | translate }}</h4>
                  @if (getSelectedShape(); as shape) {
                    <div class="space-y-3">
                  <div>
                    <label class="block text-xs text-slate-600 mb-1">{{ 'editor.color' | translate }}</label>
                    <input 
                      type="color" 
                      [value]="shape.color"
                      (change)="updateShapeColor(shape.id, $any($event.target).value)"
                      class="w-full h-10 rounded border border-slate-300 cursor-pointer">
                  </div>
                  <div>
                    <label class="block text-xs text-slate-600 mb-1">{{ 'editor.type' | translate }}</label>
                    <div class="text-sm text-slate-900">
                      {{ shape.type === 'polygon' ? ('editor.polygon' | translate) : ('editor.square' | translate) }}
                    </div>
                  </div>
                      <div>
                        <label class="block text-xs text-slate-600 mb-1">{{ 'editor.vertices' | translate }}</label>
                        <div class="text-sm text-slate-900">{{ shape.points.length }}</div>
                      </div>
                    </div>
                  }
                </div>
              }
              </div>
            }
          </div>

          <!-- Toggle button (when sidebar is closed) -->
          @if (!sidebarOpen) {
            <button 
              (click)="sidebarOpen = true"
              class="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-slate-200 rounded-r-md px-2 py-4 shadow-md hover:bg-slate-50 transition-colors">
              <svg class="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          }

          <!-- Map container -->
          <div class="flex-1 overflow-hidden relative">
            <div #mapContainer class="w-full h-full"></div>

          <!-- Coordinate display -->
          <div class="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-md shadow-lg text-sm">
            <div class="text-slate-600">{{ 'editor.coordinates' | translate }}:</div>
            <div class="font-mono text-slate-900">{{ mouseX.toFixed(1) }}m, {{ mouseY.toFixed(1) }}m</div>
          </div>

          <!-- Hint -->
          <div class="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-md shadow-lg text-xs text-slate-600 max-w-xs">
            @if (currentTool === 'polygon') {
              <div>{{ 'editor.hintPolygon' | translate }}</div>
            }
            @if (currentTool === 'square') {
              <div>{{ 'editor.hintSquare' | translate }}</div>
            }
            @if (selectedShapeId) {
              <div class="mt-1 text-slate-500">
                {{ 'common.delete' | translate }}: Delete
              </div>
            }
          </div>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .selected {
      stroke-width: 3 !important;
      stroke: #3b82f6 !important;
    }
  `]
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer', { static: false }) mapContainer!: ElementRef<HTMLDivElement>;
  
  map!: Map;
  vectorSource!: VectorSource;
  vectorLayer!: VectorLayer<VectorSource>;
  drawInteraction?: Draw;
  modifyInteraction?: Modify;
  selectInteraction?: Select;

  currentLang: 'ru' | 'kk' = 'kk';

  // Editor state
  currentTool: 'polygon' | 'square' = 'polygon';
  currentColor = '#3b82f6';
  shapes: Shape[] = [];
  selectedShapeId: string | null = null;
  
  // Zoom settings
  minZoom = 0.5;
  maxZoom = 5.0;
  zoomStep = 0.1;
  
  // Coordinate bounds (in meters)
  xMin = -1;
  yMin = -1;
  xMax = 100; // Can be adjusted from 15 to 100
  yMax = 100; // Can be adjusted from 15 to 100

  // Mouse coordinates (in meters)
  mouseX = 0;
  mouseY = 0;

  // Sidebar state
  sidebarOpen = true;

  private readonly authService = inject(AuthService);
  private readonly userStore = inject(UserStore);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  // Reactive auth state (must be after inject() calls)
  readonly isAuthenticated = this.userStore.isAuthenticated;
  readonly isOwnerOrAdmin = this.userStore.isOwnerOrAdmin;
  readonly isAdmin = this.userStore.isAdmin;
  readonly currentUser = this.userStore.currentUser;

  ngOnInit() {
    const saved = (localStorage.getItem('lang') as 'ru' | 'kk' | null);
    this.currentLang = saved ?? 'kk';
    this.translate.setDefaultLang('kk');
    this.translate.use(this.currentLang);
  }

  ngAfterViewInit() {
    this.initMap();
  }

  ngOnDestroy() {
    if (this.map) {
      this.map.setTarget(undefined);
    }
  }

  initMap() {
    // Create custom zero projection (meters, no geographic transformation)
    const zeroProjection = new Projection({
      code: 'ZERO',
      units: 'm',
      extent: [
        this.xMin * 1000, // Convert to mm for better precision
        this.yMin * 1000,
        this.xMax * 1000,
        this.yMax * 1000
      ]
    });

    // Register the projection
    addProjection(zeroProjection);

    // Create vector source for shapes
    this.vectorSource = new VectorSource();

    // Create vector layer with custom style
    this.vectorLayer = new VectorLayer({
      source: this.vectorSource,
      style: (feature) => {
        const shape = (feature.get('shape') as Shape);
        if (!shape) return undefined;

        return new Style({
          stroke: new Stroke({
            color: shape.color,
            width: 2
          }),
          fill: new Fill({
            color: shape.color + '4D' // Add alpha
          })
        });
      }
    });

    // Create map view with zero projection
    const view = new View({
      projection: zeroProjection,
      center: [
        ((this.xMax + this.xMin) / 2) * 1000,
        ((this.yMax + this.yMin) / 2) * 1000
      ],
      zoom: 1,
      extent: [
        this.xMin * 1000,
        this.yMin * 1000,
        this.xMax * 1000,
        this.yMax * 1000
      ]
    });

    // Create map
    this.map = new Map({
      target: this.mapContainer.nativeElement,
      layers: [this.vectorLayer],
      view: view
    });

    // Setup interactions
    this.setupInteractions();

    // Update mouse coordinates on pointer move
    this.map.on('pointermove', (e) => {
      const coord = e.coordinate;
      this.mouseX = coord[0] / 1000; // Convert back from mm
      this.mouseY = coord[1] / 1000;
    });
  }

  setupInteractions() {
    // Select interaction
    this.selectInteraction = new Select({
      style: (feature) => {
        const shape = (feature.get('shape') as Shape);
        if (!shape) return undefined;

        return new Style({
          stroke: new Stroke({
            color: '#3b82f6',
            width: 3
          }),
          fill: new Fill({
            color: shape.color + '4D'
          }),
          image: new Circle({
            radius: 6,
            fill: new Fill({ color: '#3b82f6' }),
            stroke: new Stroke({ color: 'white', width: 2 })
          })
        });
      }
    });

    this.selectInteraction.on('select', (e) => {
      if (e.selected.length > 0) {
        const feature = e.selected[0];
        const shape = feature.get('shape') as Shape;
        this.selectedShapeId = shape.id;
      } else {
        this.selectedShapeId = null;
      }
    });

    this.map.addInteraction(this.selectInteraction);

    // Modify interaction for vertex editing
    this.modifyInteraction = new Modify({
      features: this.selectInteraction.getFeatures(),
      style: new Style({
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: '#3b82f6' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      })
    });

    this.modifyInteraction.on('modifyend', (e) => {
      const feature = e.features.getArray()[0];
      const shape = feature.get('shape') as Shape;
      const geometry = feature.getGeometry();
      
      if (geometry instanceof Polygon) {
        const coordinates = geometry.getCoordinates()[0];
        shape.points = coordinates.map(coord => ({
          x: coord[0] / 1000,
          y: coord[1] / 1000
        }));
        // Remove last duplicate point
        if (shape.points.length > 0 && 
            shape.points[0].x === shape.points[shape.points.length - 1].x &&
            shape.points[0].y === shape.points[shape.points.length - 1].y) {
          shape.points.pop();
        }
      }
    });

    this.map.addInteraction(this.modifyInteraction);
  }

  setLang(lang: 'ru' | 'kk') {
    this.currentLang = lang;
    localStorage.setItem('lang', lang);
    this.translate.use(lang);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  // Editor methods
  setTool(tool: 'polygon' | 'square') {
    this.currentTool = tool;
    
    // Remove existing draw interaction
    if (this.drawInteraction) {
      this.map.removeInteraction(this.drawInteraction);
      this.drawInteraction = undefined;
    }

    // Deselect when switching tools
    this.selectedShapeId = null;
    if (this.selectInteraction) {
      this.selectInteraction.getFeatures().clear();
    }

    if (!this.map) return;

    // Create draw interaction based on tool
    if (tool === 'polygon') {
      this.drawInteraction = new Draw({
        source: this.vectorSource,
        type: 'Polygon',
        style: new Style({
          stroke: new Stroke({
            color: this.currentColor,
            width: 2
          }),
          fill: new Fill({
            color: this.currentColor + '4D'
          })
        })
      });

      this.drawInteraction.on('drawend', (e) => {
        const feature = e.feature;
        const geometry = feature.getGeometry() as Polygon;
        const coordinates = geometry.getCoordinates()[0];
        
        const shape: Shape = {
          id: Date.now().toString(),
          type: 'polygon',
          points: coordinates.slice(0, -1).map(coord => ({
            x: coord[0] / 1000,
            y: coord[1] / 1000
          })),
          color: this.currentColor
        };

        feature.set('shape', shape);
        this.shapes.push(shape);

        // Remove draw interaction after drawing
        if (this.drawInteraction) {
          this.map.removeInteraction(this.drawInteraction);
          this.drawInteraction = undefined;
        }
      });
    } else if (tool === 'square') {
      this.drawInteraction = new Draw({
        source: this.vectorSource,
        type: 'Circle', // We'll convert to rectangle
        style: new Style({
          stroke: new Stroke({
            color: this.currentColor,
            width: 2
          }),
          fill: new Fill({
            color: this.currentColor + '4D'
          })
        })
      });

      // For square, we need custom handling
      // OpenLayers doesn't have direct rectangle drawing, so we'll use a workaround
      // Using Polygon with 4 points or Box interaction
      this.drawInteraction = new Draw({
        source: this.vectorSource,
        type: 'Polygon',
        style: new Style({
          stroke: new Stroke({
            color: this.currentColor,
            width: 2
          }),
          fill: new Fill({
            color: this.currentColor + '4D'
          })
        }),
        geometryFunction: (coordinates, geometry) => {
          // Force rectangle shape
          if (!geometry) {
            geometry = new Polygon([]);
          }
          const coords = coordinates as Coordinate[];
          const start = coords[0];
          const end = coords[coords.length - 1];
          
          const minX = Math.min(start[0], end[0]);
          const maxX = Math.max(start[0], end[0]);
          const minY = Math.min(start[1], end[1]);
          const maxY = Math.max(start[1], end[1]);
          
          const rectCoords: Coordinate[] = [
            [minX, minY],
            [maxX, minY],
            [maxX, maxY],
            [minX, maxY],
            [minX, minY]
          ];
          
          geometry.setCoordinates([rectCoords]);
          return geometry;
        }
      });

      this.drawInteraction.on('drawend', (e) => {
        const feature = e.feature;
        const geometry = feature.getGeometry() as Polygon;
        const coordinates = geometry.getCoordinates()[0];
        
        const shape: Shape = {
          id: Date.now().toString(),
          type: 'square',
          points: [
            { x: coordinates[0][0] / 1000, y: coordinates[0][1] / 1000 },
            { x: coordinates[2][0] / 1000, y: coordinates[2][1] / 1000 }
          ],
          color: this.currentColor
        };

        feature.set('shape', shape);
        this.shapes.push(shape);

        // Remove draw interaction after drawing
        if (this.drawInteraction) {
          this.map.removeInteraction(this.drawInteraction);
          this.drawInteraction = undefined;
        }
      });
    }

    if (this.drawInteraction) {
      this.map.addInteraction(this.drawInteraction);
    }
  }


  getSelectedShape(): Shape | null {
    if (!this.selectedShapeId) return null;
    return this.shapes.find(s => s.id === this.selectedShapeId) || null;
  }

  deleteShape(shapeId: string) {
    if (confirm(this.translate.instant('editor.confirmDeleteShape'))) {
      // Remove from shapes array
      this.shapes = this.shapes.filter(s => s.id !== shapeId);
      
      // Remove feature from map
      if (this.vectorSource) {
        const features = this.vectorSource.getFeatures();
        const feature = features.find(f => (f.get('shape') as Shape)?.id === shapeId);
        if (feature) {
          this.vectorSource.removeFeature(feature);
        }
      }
      
      if (this.selectedShapeId === shapeId) {
        this.selectedShapeId = null;
        if (this.selectInteraction) {
          this.selectInteraction.getFeatures().clear();
        }
      }
    }
  }

  updateShapeColor(shapeId: string, color: string) {
    const shape = this.shapes.find(s => s.id === shapeId);
    if (shape) {
      shape.color = color;
      
      // Update feature style on map
      if (this.vectorSource) {
        const features = this.vectorSource.getFeatures();
        const feature = features.find(f => (f.get('shape') as Shape)?.id === shapeId);
        if (feature) {
          feature.setStyle(new Style({
            stroke: new Stroke({
              color: color,
              width: 2
            }),
            fill: new Fill({
              color: color + '4D'
            })
          }));
        }
      }
    }
  }

  // Zoom functions
  zoomIn() {
    if (this.map) {
      const view = this.map.getView();
      const currentZoom = view.getZoom() || 1;
      view.setZoom(Math.min(this.maxZoom, currentZoom + this.zoomStep));
    }
  }

  zoomOut() {
    if (this.map) {
      const view = this.map.getView();
      const currentZoom = view.getZoom() || 1;
      view.setZoom(Math.max(this.minZoom, currentZoom - this.zoomStep));
    }
  }

  resetZoom() {
    if (this.map) {
      const view = this.map.getView();
      view.setZoom(1);
      view.setCenter([
        ((this.xMax + this.xMin) / 2) * 1000,
        ((this.yMax + this.yMin) / 2) * 1000
      ]);
    }
  }

  get zoomLevel(): number {
    if (this.map) {
      return this.map.getView().getZoom() || 1;
    }
    return 1;
  }

  selectShape(id: string) {
    if (this.selectInteraction) {
      const features = this.vectorSource.getFeatures();
      const feature = features.find(f => (f.get('shape') as Shape)?.id === id);
      if (feature) {
        this.selectInteraction.getFeatures().clear();
        this.selectInteraction.getFeatures().push(feature);
      }
    }
  }

  clearAll() {
    if (confirm(this.translate.instant('editor.confirmClear'))) {
      this.shapes = [];
      if (this.vectorSource) {
        this.vectorSource.clear();
      }
      this.selectedShapeId = null;
      if (this.selectInteraction) {
        this.selectInteraction.getFeatures().clear();
      }
    }
  }

  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      // Cancel drawing or deselect
      if (this.drawInteraction) {
        this.map.removeInteraction(this.drawInteraction);
        this.drawInteraction = undefined;
      }
      if (this.selectedShapeId) {
        this.selectedShapeId = null;
        if (this.selectInteraction) {
          this.selectInteraction.getFeatures().clear();
        }
      }
    } else if (event.key === 'Delete' && this.selectedShapeId) {
      this.deleteShape(this.selectedShapeId);
    }
  }
}
