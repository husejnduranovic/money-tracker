import { Injectable } from '@nestjs/common';
import * as oidc from 'openid-client';
import { env } from '../env.js';
import { unnamedUser } from '../text/bs.js';

const REDIRECT_URI = `${env.APP_URL}/api/auth/google/callback`;

/** One-time codes that tie Google's answer to the browser that started the login. */
export interface LoginChecks {
  state: string; // the answer belongs to this browser
  nonce: string; // the identity was made for this login and can't be reused
  codeVerifier: string; // PKCE: a stolen code is useless without it
}

export interface GoogleProfile {
  sub: string; // Google's permanent id for the person
  email: string;
  name: string;
}

@Injectable()
export class GoogleLoginService {
  private config?: Promise<oidc.Configuration>;

  get isConfigured(): boolean {
    return env.GOOGLE_CLIENT_ID !== '' && env.GOOGLE_CLIENT_SECRET !== '';
  }

  /** The Google address to send the browser to, and the codes to remember until it comes back. */
  async start(): Promise<{ url: string; checks: LoginChecks }> {
    const checks: LoginChecks = {
      state: oidc.randomState(),
      nonce: oidc.randomNonce(),
      codeVerifier: oidc.randomPKCECodeVerifier(),
    };
    const url = oidc.buildAuthorizationUrl(await this.getConfig(), {
      redirect_uri: REDIRECT_URI,
      scope: 'openid email profile',
      state: checks.state,
      nonce: checks.nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(checks.codeVerifier),
      code_challenge_method: 'S256',
      prompt: 'select_account', // lets people with more than one account choose
    });
    return { url: url.href, checks };
  }

  /** Verifies Google's answer and returns who logged in. Throws if anything doesn't match. */
  async finish(query: string, checks: LoginChecks): Promise<GoogleProfile> {
    // Checks state, exchanges the code, then checks the signature, issuer, audience, expiry and nonce.
    const tokens = await oidc.authorizationCodeGrant(
      await this.getConfig(),
      new URL(`${REDIRECT_URI}${query}`),
      {
        expectedState: checks.state,
        expectedNonce: checks.nonce,
        pkceCodeVerifier: checks.codeVerifier,
        idTokenExpected: true,
      },
    );
    const claims = tokens.claims();
    if (!claims || typeof claims.email !== 'string' || claims.email_verified !== true) {
      throw new Error('Google did not return a verified email');
    }
    const name = typeof claims.name === 'string' ? claims.name.trim() : '';
    return {
      sub: claims.sub,
      email: claims.email,
      name: name.slice(0, 100) || unnamedUser, // never the email, because group members see names
    };
  }

  /** Google's addresses and keys, loaded on the first login and then reused. */
  private getConfig(): Promise<oidc.Configuration> {
    this.config ??= oidc
      .discovery(
        new URL('https://accounts.google.com'),
        env.GOOGLE_CLIENT_ID,
        env.GOOGLE_CLIENT_SECRET,
        undefined,
        { execute: [oidc.enableNonRepudiationChecks] }, // also check the identity's signature
      )
      .catch((error: unknown) => {
        this.config = undefined; // try again at the next login
        throw error;
      });
    return this.config;
  }
}
