import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import type { ClientApplication } from '@fmi-identity/sdk/browser';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

/** Gets an authorization code from FMI Identity, in a separate window */
@Injectable({
  providedIn: 'root'
})
export class IdentitySignInService {

  constructor(private readonly http: HttpClient) {}

  private preparedRequest: PreparedRequest | null = null;

  /**
   * Prepares everything needed to open FMI Identity, because browsers may block windows that are not
   * opened as soon as the user clicks. Returns whether signing in with FMI Identity is available.
   */
  async prepare(config?: IdentitySignInConfig): Promise<boolean> {
    if(!config) {
      const url = `${environment.apiUrl}/auth/sign-in/fmi-identity`;
      ({ config } = await firstValueFrom(this.http.get<{ config: IdentitySignInConfig | null }>(url)));
    }
    if(!config) {
      return false;
    }
    const { ClientApplication } = await import('@fmi-identity/sdk/browser');
    const client = new ClientApplication({ clientId: config.clientId, authority: config.authority });
    this.preparedRequest = { client, config, ...await this.createSecrets() };
    return true;
  }

  /** Has to be called right when the user clicks. */
  async requestCode(): Promise<{ code: string; codeVerifier: string; }> {
    const { client, config, state, codeVerifier, codeChallenge } = this.preparedRequest;
    const result = client.acquireAuthenticationCode({
      scopes: config.scopes,
      redirectUri: config.redirectUri,
      state,
      codeChallenge,
      codeChallengeMethod: 'S256',
      maxAge: config.maxAge,
    });
    // Each attempt uses its own secrets
    this.preparedRequest = { client, config, ...await this.createSecrets() };
    const { code } = await result;
    return { code, codeVerifier };
  }

  private async createSecrets() {
    const codeVerifier = this.encode(crypto.getRandomValues(new Uint8Array(32)));
    const codeChallenge = this.encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier))));
    const state = this.encode(crypto.getRandomValues(new Uint8Array(16)));
    return { codeVerifier, codeChallenge, state };
  }

  /** Base64, with the characters allowed in URLs */
  private encode(bytes: Uint8Array): string {
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

}

export interface IdentitySignInConfig {
  clientId: string;
  authority: string;
  redirectUri: string;
  scopes: Parameters<ClientApplication['acquireAuthenticationCode']>[0]['scopes'];
  /** Ask for the password again if it was entered more than this many seconds ago */
  maxAge?: number;
}

interface PreparedRequest {
  client: ClientApplication;
  config: IdentitySignInConfig;
  state: string;
  codeVerifier: string;
  codeChallenge: string;
}
