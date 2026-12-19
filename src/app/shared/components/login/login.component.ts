import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { RecaptchaComponent, RecaptchaModule } from 'ng-recaptcha';
import { firstValueFrom, Subscription } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { IdentitySignInService } from '../../../services/identity-sign-in.service';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { LoadingComponent } from '../loading/loading.component';
import { ProblemReportButtonComponent } from '../../../components/problem-report/problem-report.component';
import { getAreaPath, getLandingUrl } from '../../../lib/utils';
import { SessionUser } from '../../../lib/types';
import { ThemeService } from '../../../services/theme.service';
import { AppControlsComponent } from '../app-controls/app-controls.component';
import { ThemedImageDirective } from '../../directives/themed-image.directive';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  imports: [
    ReactiveFormsModule,
    RecaptchaModule,
    MatDialogModule,
    MatSnackBarModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ProblemReportButtonComponent,
    LoadingComponent,
    RouterLink,
    AppControlsComponent,
    ThemedImageDirective,
  ],
})
export class LoginComponent implements OnInit, OnDestroy {

  constructor(
    private auth: AuthService,
    private identitySignIn: IdentitySignInService,
    private router: Router,
    private snackBar: MatSnackBar,
    private route: ActivatedRoute,
    protected themeService: ThemeService,
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.queryParams.subscribe(params => {
      this.nextRoute = params['next'];
    });
    this.identitySignIn.prepare().then(
      isAvailable => this.canUseIdentity = isAvailable,
      error => console.error(error),
    );
  }

  ngOnDestroy(): void {
    this.routeSub.unsubscribe();
  }

  routeSub: Subscription;

  loading: boolean = false;
  canUseIdentity = false;

  loginForm = new FormGroup({
    'email': new FormControl(null, [Validators.email, Validators.required]),
    'password': new FormControl(null, [Validators.minLength(6), Validators.required]),
  });

  forgotPasswordForm = new FormGroup({
    'email': new FormControl(null, [Validators.email, Validators.required]),
  });

  view: 'login' | 'forgotPassword' = 'login';

  nextRoute: string = null;

  captchaToken: string = null;

  @ViewChild('captcha') captchaComponent: RecaptchaComponent;

  solvedCaptcha(captchaToken: string) {
    this.captchaToken = captchaToken;
  }

  changeView(view: typeof this.view) {
    this.view = view;
    this.captchaToken = null;
  }

  handleSuccessfulLogin(user: SessionUser) {
    if(user.type) {
      this.router.navigateByUrl(getLandingUrl(user, this.nextRoute));
    } else {
      this.router.navigate([getAreaPath(user)], { queryParams: { next: this.nextRoute } });
    }
  }

  async signInWithIdentity() {
    let request: Awaited<ReturnType<IdentitySignInService['requestCode']>>;
    try {
      request = await this.identitySignIn.requestCode();
    } catch(error) {
      if(error?.code !== 'POPUP_CLOSED_BY_USER') {
        this.snackBar.open($localize`Autentificarea cu FMI Identity a eșuat. Încercați din nou.`);
      }
      return;
    }
    this.loading = true;
    const result = await firstValueFrom(this.auth.signInWithIdentity(request.code, request.codeVerifier));
    if(result.error) {
      this.loading = false;
    } else {
      this.handleSuccessfulLogin(result.user);
    }
  }

  signIn() {
    const email = this.loginForm.get('email')?.value;
    const password = this.loginForm.get('password')?.value;
    this.loading = true;
    this.auth.signInWithEmailAndPassword(email, password, this.captchaToken).subscribe(res => {
      if(res.error) {
        this.handleError(res.error);
        this.loading = false;
      } else {
        this.handleSuccessfulLogin(res.user);
      }
    })
  }

  async sendForgotPasswordEmail() {
    const email = this.forgotPasswordForm.get('email')?.value;
    this.loading = true;
    try {
      await firstValueFrom(this.auth.sendResetPasswordEmail(email, this.captchaToken));
      this.snackBar.open($localize`E-mailul de resetare a parolei a fost trimis.`);
    } finally {
      this.loading = false;
      this.captchaComponent.reset();
    }
  }

  private handleError(err: string) {
    const emailControl = this.loginForm.get('email');
    const passwordControl = this.loginForm.get('password');;
    switch(err) {
      case 'EMAIL_NOT_FOUND':
        emailControl?.setErrors({"notExists": true});
        break;
      case 'WRONG_PASSWORD':
        passwordControl?.setErrors({"wrong": true});
        break;
    }
    this.captchaComponent.reset();
  }

}
