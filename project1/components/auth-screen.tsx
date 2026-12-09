'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Activity,
  Boxes,
  LockKeyhole,
  Sparkles,
  HeartPulse,
  PackageCheck,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from './auth-provider'

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/login" className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="brand-mark">
        <ShieldCheck size={25} />
      </span>
      <span className="brand-name">
        MEDIGUARD <b>AI</b>
        <small>INTELLIGENT INVENTORY</small>
      </span>
    </Link>
  )
}

export function AuthScreen({
  mode,
}: {
  mode: 'login' | 'register' | 'forgot-password' | 'reset-password'
}) {
  const { login } = useAuth()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [visible, setVisible] = useState(false)
  const [terms, setTerms] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const register = mode === 'register'
  const unavailable =
    mode === 'forgot-password' || mode === 'reset-password'

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (register && password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    if (register && !terms) {
      setError('Please accept the terms to continue.')
      return
    }

    setPending(true)

    try {
      if (register) {
        await api('/register', {
          method: 'POST',
          body: { email, password },
        })
        setSuccess(true)
      } else {
        await login(email, password)
        router.push('/dashboard')
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="mg-auth">
      <section className="mg-auth-visual">
        <Brand light />

        <div className="mg-auth-hero">
          <div className="mg-auth-tag">
            <span />
            INTELLIGENCE FOR BETTER CARE
          </div>

          <h1>
            Protecting
            <br />
            every <span>medicine.</span>
            <br />
            Empowering
            <br />
            every <span>decision.</span>
          </h1>

          <p>
            Intelligent healthcare inventory management that helps
            your team anticipate shortages, monitor stock and stay
            prepared when it matters most.
          </p>

          <div className="mg-auth-highlights">
            <div className="mg-auth-highlight">
              <div className="mg-auth-highlight-icon">
                <Activity size={20} />
              </div>
              <div>
                <strong>Smart inventory intelligence</strong>
                <small>Understand your stock at a glance.</small>
              </div>
            </div>

            <div className="mg-auth-highlight">
              <div className="mg-auth-highlight-icon">
                <PackageCheck size={20} />
              </div>
              <div>
                <strong>Early stockout awareness</strong>
                <small>Stay ahead of potential shortages.</small>
              </div>
            </div>

            <div className="mg-auth-highlight">
              <div className="mg-auth-highlight-icon">
                <HeartPulse size={20} />
              </div>
              <div>
                <strong>Healthcare focused</strong>
                <small>Make inventory decisions with clarity.</small>
              </div>
            </div>
          </div>

          <div className="mg-auth-trust">
            <ShieldCheck size={17} />
            BUILT FOR HEALTHCARE TEAMS
          </div>
        </div>

        <div className="mg-auth-footer">
          <span>MEDIGUARD AI</span>
          <span>© 2026</span>
        </div>
      </section>

      <section className="mg-auth-main">
        <div className="mg-auth-mobile-brand">
          <Brand />
        </div>

        <div className="mg-auth-card">
          <div className="mg-auth-heading">
            <div className="mg-auth-workspace">
              <Sparkles size={15} />
              YOUR INVENTORY WORKSPACE
            </div>

            <h2>
              {unavailable
                ? mode === 'forgot-password'
                  ? 'Reset your password'
                  : 'Set a new password'
                : register
                  ? 'Create your account'
                  : 'Welcome back'}
            </h2>

            <p>
              {unavailable
                ? 'Password recovery requires a backend integration.'
                : register
                  ? 'Create your account and get started.'
                  : 'Sign in to continue managing what matters most.'}
            </p>
          </div>

          {unavailable ? (
            <div className="mg-auth-message">
              <div className="mg-auth-message-icon">
                <LockKeyhole size={25} />
              </div>
              <h3>Not available yet</h3>
              <p>
                Your backend does not currently provide password reset
                endpoints. Contact your administrator for account help.
              </p>
              <Link href="/login" className="mg-auth-link">
                Back to sign in
              </Link>
            </div>
          ) : success ? (
            <div className="mg-auth-message">
              <div className="mg-auth-message-icon">
                <ShieldCheck size={25} />
              </div>
              <h3>Account created!</h3>
              <p>
                Your registration was successful. You can now sign in.
              </p>
              <Link href="/login" className="mg-auth-submit">
                Continue to sign in <ArrowRight size={18} />
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mg-auth-form">
              <label className="mg-auth-field">
                Email address
                <input
                  type="email"
                  placeholder="you@hospital.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>

              <label className="mg-auth-field">
                Password

                <div className="mg-auth-password">
                  <input
                    type={visible ? 'text' : 'password'}
                    placeholder={
                      register ? 'At least 8 characters' : 'Enter your password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={register ? 8 : undefined}
                    maxLength={128}
                    autoComplete={
                      register ? 'new-password' : 'current-password'
                    }
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    aria-label={visible ? 'Hide password' : 'Show password'}
                  >
                    {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </label>

              {register && (
                <>
                  <div className="mg-auth-strength">
                    <span
                      style={{
                        width: `${Math.min(100, password.length * 8)}%`,
                      }}
                    />
                  </div>

                  <p className="mg-auth-hint">
                    Use a unique password with at least 8 characters.
                  </p>

                  <label className="mg-auth-field">
                    Confirm password
                    <input
                      type={visible ? 'text' : 'password'}
                      placeholder="Confirm your password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      minLength={8}
                      maxLength={128}
                      autoComplete="new-password"
                      required
                    />
                  </label>

                  <label className="mg-auth-terms">
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(e) => setTerms(e.target.checked)}
                    />
                    I agree to the terms and conditions
                  </label>
                </>
              )}

              {!register && (
                <div className="mg-auth-options">
                  <span>
                    <LockKeyhole size={13} />
                    Secure account access
                  </span>
                  <Link href="/forgot-password">Forgot password?</Link>
                </div>
              )}

              {error && (
                <div className="mg-auth-error" role="alert">
                  {error}
                </div>
              )}

              <button
                className="mg-auth-submit"
                disabled={pending}
                type="submit"
              >
                {pending
                  ? 'Please wait…'
                  : register
                    ? 'Create account'
                    : 'Sign in to your account'}
                <ArrowRight size={18} />
              </button>

              <p className="mg-auth-switch">
                {register
                  ? 'Already have an account?'
                  : 'New to MEDIGUARD AI?'}{' '}
                <Link href={register ? '/login' : '/register'}>
                  {register ? 'Sign in' : 'Create an account'}
                </Link>
              </p>
            </form>
          )}

          <div className="mg-auth-bottom">
            <Boxes size={17} />
            A more confident way to manage inventory.
          </div>
        </div>
      </section>
    </main>
  )
}