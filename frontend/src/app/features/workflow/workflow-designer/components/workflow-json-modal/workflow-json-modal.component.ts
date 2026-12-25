import { Component, Input, Output, EventEmitter, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkflowConfig } from '../../../models/workflow.models';

@Component({
  selector: 'app-workflow-json-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop animate-fade-in" (click)="close.emit()">
      <div class="json-modal-container animate-scale-up" (click)="$event.stopPropagation()">
        <!-- Modal Header -->
        <div class="modal-header">
          <div class="header-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="modal-icon">
              <polyline points="16 18 22 12 16 6"/>
              <polyline points="8 6 2 12 8 18"/>
            </svg>
            <div>
              <h3>Workflow JSON Inspector</h3>
              <span class="sub-desc">Authoritative WorkflowConfig data structure</span>
            </div>
          </div>
          <button class="btn-close-modal" (click)="close.emit()" title="Close (Esc)">&times;</button>
        </div>

        <!-- Toolbar info row -->
        <div class="modal-sub-bar">
          <div class="meta-tags">
            <span class="meta-tag">Code: <strong>{{ workflowConfig?.workflowCode }}</strong></span>
            <span class="meta-tag">States: <strong>{{ workflowConfig?.states?.length || 0 }}</strong></span>
            <span class="meta-tag">Version: <strong>{{ workflowConfig?.version || 1 }}</strong></span>
          </div>
          <button class="btn-copy-bar" (click)="copyToClipboard()" [class.copied]="copied()">
            @if (copied()) {
              <span class="copied-badge">✓ Copied!</span>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="copy-icon">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
              <span>Copy JSON</span>
            }
          </button>
        </div>

        <!-- Code Viewer Body -->
        <div class="modal-body-code">
          <div class="line-numbers-col">
            @for (lineNum of lineNumbers(); track lineNum) {
              <span>{{ lineNum }}</span>
            }
          </div>
          <div class="code-col">
            <pre><code>{{ formattedJson() }}</code></pre>
          </div>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <div class="footer-left">
            <span class="char-count">{{ formattedJson().length }} characters &bull; {{ lineNumbers().length }} lines</span>
          </div>
          <div class="footer-actions">
            <button class="btn-sec" (click)="downloadJson()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              <span>Download JSON</span>
            </button>
            <button class="btn-pri" (click)="close.emit()">Close</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1050;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .json-modal-container {
      width: 100%;
      max-width: 860px;
      max-height: 88vh;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 12px;
      box-shadow: var(--shadow-xl);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border-subtle);
    }

    .header-title {
      display: flex;
      align-items: center;
      gap: 12px;

      h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: var(--text-primary);
      }
    }

    .modal-icon {
      width: 20px;
      height: 20px;
      color: var(--color-primary);
    }

    .sub-desc {
      font-size: 11.5px;
      color: var(--text-muted);
    }

    .btn-close-modal {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }
    }

    .modal-sub-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 20px;
      background: var(--bg-surface);
      border-bottom: 1px solid var(--border-subtle);
    }

    .meta-tags {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .meta-tag {
      font-size: 11px;
      color: var(--text-muted);

      strong {
        color: var(--text-primary);
      }
    }

    .btn-copy-bar {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: var(--color-primary-light);
      border: 1px solid var(--color-primary-border);
      border-radius: 5px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--color-primary);
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--color-primary-light);
        color: var(--color-primary-hover);
      }

      &.copied {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.35);
        color: #10b981;
      }
    }

    .copy-icon {
      width: 13px;
      height: 13px;
    }

    .modal-body-code {
      flex: 1;
      min-height: 250px;
      max-height: calc(88vh - 160px);
      overflow-y: auto;
      display: flex;
      background: var(--bg-inset);
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
      font-size: 12px;
      line-height: 1.6;
    }

    .line-numbers-col {
      padding: 16px 12px 16px 16px;
      border-right: 1px solid var(--border-subtle);
      color: var(--text-muted);
      text-align: right;
      user-select: none;
      display: flex;
      flex-direction: column;
    }

    .code-col {
      flex: 1;
      padding: 16px 20px;
      color: var(--text-primary);
      overflow-x: auto;

      pre {
        margin: 0;
      }

      code {
        color: var(--color-primary);
      }
    }

    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 20px;
      background: var(--bg-subtle);
      border-top: 1px solid var(--border-subtle);
    }

    .char-count {
      font-size: 11px;
      color: var(--text-muted);
    }

    .footer-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .btn-sec {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-primary);
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--bg-surface-hover);
      }
    }

    .btn-pri {
      padding: 6px 16px;
      background: var(--color-primary);
      border: none;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      color: #ffffff;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--color-primary-hover);
      }
    }

    .btn-svg {
      width: 14px;
      height: 14px;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    @keyframes scaleUp {
      from { transform: scale(0.96); opacity: 0; }
      to { transform: scale(1); opacity: 1; }
    }

    .animate-fade-in { animation: fadeIn 180ms ease forwards; }
    .animate-scale-up { animation: scaleUp 180ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  `]
})
export class WorkflowJsonModalComponent {
  @Input() workflowConfig: WorkflowConfig | null = null;
  @Output() close = new EventEmitter<void>();

  readonly copied = signal<boolean>(false);

  readonly formattedJson = computed<string>(() => {
    return JSON.stringify(this.workflowConfig, null, 2) || '{}';
  });

  readonly lineNumbers = computed<number[]>(() => {
    const lines = this.formattedJson().split('\n').length;
    return Array.from({ length: lines }, (_, i) => i + 1);
  });

  copyToClipboard(): void {
    navigator.clipboard.writeText(this.formattedJson()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2200);
    });
  }

  downloadJson(): void {
    const config = this.workflowConfig;
    if (!config) return;
    const blob = new Blob([this.formattedJson()], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.workflowCode.toLowerCase()}-config.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }
}
