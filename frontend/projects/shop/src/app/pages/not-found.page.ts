import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MessageComponent } from '../parts/message.component';

@Component({
  selector: 'shop-not-found',
  imports: [RouterLink, MessageComponent],
  template: `<shop-message title="There is no page here" text="The link may be old, or mistyped."><a routerLink="/" class="btn btn-primary btn-lg">Go to the shop</a></shop-message>`,
})
export class NotFoundPage {}
