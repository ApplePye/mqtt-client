/**
 * React-Context, über den die Services allen Komponenten zur Verfügung stehen
 * (Integrationsschicht – gehört keinem Arbeitspaket allein).
 */
import { createContext } from 'react'
import type { Services } from './services'

export const ServicesContext = createContext<Services | null>(null)
