'use client'

import React, { useState, useRef, useEffect } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { FiShield, FiUser, FiActivity, FiFileText, FiMic, FiUploadCloud, FiCheckCircle, FiAlertTriangle, FiPhone, FiDollarSign, FiHeart, FiRefreshCw, FiArrowRight, FiCheck, FiX, FiMicOff, FiLoader } from 'react-icons/fi'

// ─── Constants ───
const HEALTH_AGENT_ID = '699ec013346f4f61f76afe23'
const VOICE_AGENT_ID = '699ec0137993f7359c9974e3'
const POLICY_AGENT_ID = '699ec0131cd6869b905bdbd7'

const STEPS = [
  { id: 1, label: 'Health Details', icon: FiUser },
  { id: 2, label: 'Screening Result', icon: FiActivity },
  { id: 3, label: 'Medical Checkup', icon: FiHeart },
  { id: 4, label: 'Policy Recommendation', icon: FiDollarSign },
]

const CONDITIONS_LIST = ['Diabetes', 'Hypertension', 'Heart Disease', 'Asthma']

// ─── Types ───
interface HealthFormData {
  name: string
  age: string
  gender: string
  height: string
  weight: string
  conditions: string[]
  familyHistory: string
  smokingStatus: string
  alcoholConsumption: string
}

interface ScreeningResult {
  routing_decision: string
  risk_level: string
  risk_score: number
  routing_reason: string
  risk_factors: string[]
  health_summary: string
  applicant_name: string
}

interface PremiumBreakdownItem {
  factor: string
  impact: string
  adjustment: string
}

interface PolicyResult {
  recommended_coverage: number
  annual_premium: number
  monthly_premium: number
  risk_category: string
  risk_score: number
  premium_breakdown: PremiumBreakdownItem[]
  assessment_summary: string
  policy_tier: string
  exclusions: string[]
  recommendations: string[]
}

// ─── Sample Data ───
const SAMPLE_FORM: HealthFormData = {
  name: 'James Richardson',
  age: '42',
  gender: 'male',
  height: '178',
  weight: '85',
  conditions: ['Hypertension'],
  familyHistory: 'Father had type 2 diabetes diagnosed at age 55. Mother had mild hypertension. No family history of cancer or heart disease.',
  smokingStatus: 'former',
  alcoholConsumption: 'occasional',
}

const SAMPLE_SCREENING: ScreeningResult = {
  routing_decision: 'telemedical',
  risk_level: 'moderate',
  risk_score: 45,
  routing_reason: 'Applicant is 42 years old with controlled hypertension and former smoking history. BMI of 26.8 is slightly above normal. A tele medical checkup is sufficient given the moderate risk profile.',
  risk_factors: ['Former smoker', 'Hypertension (controlled)', 'Slightly elevated BMI', 'Family history of diabetes'],
  health_summary: 'James Richardson is a 42-year-old male with a BMI of 26.8 (slightly overweight). He has a history of hypertension and is a former smoker. Family medical history includes paternal diabetes. Overall risk profile is moderate.',
  applicant_name: 'James Richardson',
}

const SAMPLE_POLICY: PolicyResult = {
  recommended_coverage: 500000,
  annual_premium: 4250,
  monthly_premium: 375,
  risk_category: 'Moderate Risk',
  risk_score: 45,
  premium_breakdown: [
    { factor: 'Base Rate (Age 42)', impact: 'Standard', adjustment: '+0%' },
    { factor: 'BMI 26.8', impact: 'Slight Increase', adjustment: '+5%' },
    { factor: 'Former Smoker', impact: 'Moderate Increase', adjustment: '+15%' },
    { factor: 'Hypertension', impact: 'Moderate Increase', adjustment: '+12%' },
    { factor: 'Family History', impact: 'Minor Increase', adjustment: '+3%' },
  ],
  assessment_summary: 'Based on the comprehensive health assessment, James Richardson presents a moderate risk profile. The former smoking history and controlled hypertension are the primary risk factors. With appropriate coverage of $500,000, the annual premium reflects adjustments for these factors while remaining competitive for the risk category.',
  policy_tier: 'Standard',
  exclusions: ['Pre-existing hypertension complications for first 24 months', 'Smoking-related illnesses if smoking resumes within 12 months'],
  recommendations: ['Maintain regular blood pressure monitoring', 'Continue abstinence from smoking', 'Annual health checkup recommended', 'Consider supplemental critical illness coverage'],
}

// ─── Helpers ───
const currencyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 })

function calcBMI(heightCm: string, weightKg: string): string {
  const h = parseFloat(heightCm)
  const w = parseFloat(weightKg)
  if (!h || !w || h <= 0) return '--'
  const bmi = w / ((h / 100) * (h / 100))
  return bmi.toFixed(1)
}

function getRiskColor(level: string): string {
  const l = (level ?? '').toLowerCase()
  if (l === 'low') return 'bg-green-100 text-green-800 border-green-300'
  if (l === 'moderate') return 'bg-yellow-100 text-yellow-800 border-yellow-300'
  if (l === 'high') return 'bg-orange-100 text-orange-800 border-orange-300'
  if (l === 'very_high' || l === 'very high') return 'bg-red-100 text-red-800 border-red-300'
  return 'bg-secondary text-secondary-foreground'
}

function getTierColor(tier: string): string {
  const t = (tier ?? '').toLowerCase()
  if (t === 'preferred') return 'bg-green-100 text-green-800 border-green-300'
  if (t === 'standard') return 'bg-blue-100 text-blue-800 border-blue-300'
  if (t === 'substandard') return 'bg-amber-100 text-amber-800 border-amber-300'
  return 'bg-secondary text-secondary-foreground'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── ErrorBoundary ───
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sidebar Component ───
function ProgressSidebar({ currentStep, completedSteps }: { currentStep: number; completedSteps: number[] }) {
  return (
    <div className="flex flex-col gap-0">
      {STEPS.map((step, idx) => {
        const isActive = currentStep === step.id
        const isCompleted = completedSteps.includes(step.id)
        const IconComp = step.icon
        return (
          <div key={step.id} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${isCompleted ? 'bg-primary border-primary text-primary-foreground' : isActive ? 'border-primary bg-primary/10 text-primary' : 'border-muted-foreground/30 bg-background text-muted-foreground'}`}>
                {isCompleted ? <FiCheck className="w-5 h-5" /> : <IconComp className="w-4 h-4" />}
              </div>
              {idx < STEPS.length - 1 && (
                <div className={`w-0.5 h-12 transition-all duration-300 ${isCompleted ? 'bg-primary' : 'bg-muted-foreground/20'}`} />
              )}
            </div>
            <div className="pt-2">
              <p className={`text-sm font-medium transition-colors ${isActive ? 'text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>{step.label}</p>
              {isActive && <p className="text-xs text-muted-foreground mt-0.5">Current step</p>}
              {isCompleted && <p className="text-xs text-green-600 mt-0.5">Completed</p>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Mobile Stepper ───
function MobileStepper({ currentStep, completedSteps }: { currentStep: number; completedSteps: number[] }) {
  return (
    <div className="flex items-center justify-between gap-1 w-full">
      {STEPS.map((step, idx) => {
        const isActive = currentStep === step.id
        const isCompleted = completedSteps.includes(step.id)
        return (
          <React.Fragment key={step.id}>
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs font-medium transition-all ${isCompleted ? 'bg-primary border-primary text-primary-foreground' : isActive ? 'border-primary bg-primary/10 text-primary' : 'border-muted-foreground/30 text-muted-foreground'}`}>
                {isCompleted ? <FiCheck className="w-4 h-4" /> : step.id}
              </div>
              <span className={`text-[10px] leading-tight text-center max-w-[60px] ${isActive ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{step.label}</span>
            </div>
            {idx < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mt-[-16px] ${isCompleted ? 'bg-primary' : 'bg-muted-foreground/20'}`} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ─── Step 1: Health Details Form ───
function HealthDetailsForm({
  formData,
  setFormData,
  onSubmit,
  loading,
  error,
}: {
  formData: HealthFormData
  setFormData: React.Dispatch<React.SetStateAction<HealthFormData>>
  onSubmit: () => void
  loading: boolean
  error: string | null
}) {
  const bmi = calcBMI(formData.height, formData.weight)
  const bmiNum = parseFloat(bmi)
  const bmiCategory = !isNaN(bmiNum)
    ? bmiNum < 18.5 ? 'Underweight' : bmiNum < 25 ? 'Normal' : bmiNum < 30 ? 'Overweight' : 'Obese'
    : ''

  const handleConditionToggle = (condition: string) => {
    setFormData(prev => {
      if (condition === 'None') {
        return { ...prev, conditions: prev.conditions.includes('None') ? [] : ['None'] }
      }
      const filtered = prev.conditions.filter(c => c !== 'None')
      if (filtered.includes(condition)) {
        return { ...prev, conditions: filtered.filter(c => c !== condition) }
      }
      return { ...prev, conditions: [...filtered, condition] }
    })
  }

  const isFormValid = formData.name.trim() && formData.age && formData.gender && formData.height && formData.weight && formData.smokingStatus && formData.alcoholConsumption

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="border-primary/20">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <FiUser className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="font-serif text-xl">Health Details</CardTitle>
              <CardDescription>Complete the form below to begin your health screening assessment.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Personal Info */}
          <div>
            <h3 className="font-serif text-base font-semibold mb-4 flex items-center gap-2">
              <FiUser className="w-4 h-4 text-primary" /> Personal Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <Label htmlFor="name" className="text-sm font-medium">Full Name *</Label>
                <Input id="name" placeholder="John Doe" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="age" className="text-sm font-medium">Age *</Label>
                <Input id="age" type="number" placeholder="35" min={1} max={120} value={formData.age} onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">Gender *</Label>
                <Select value={formData.gender} onValueChange={(val) => setFormData(prev => ({ ...prev, gender: val }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select gender" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <Separator className="bg-border/30" />

          {/* Body Metrics */}
          <div>
            <h3 className="font-serif text-base font-semibold mb-4 flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-primary" /> Body Metrics
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="height" className="text-sm font-medium">Height (cm) *</Label>
                <Input id="height" type="number" placeholder="175" min={50} max={250} value={formData.height} onChange={(e) => setFormData(prev => ({ ...prev, height: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="weight" className="text-sm font-medium">Weight (kg) *</Label>
                <Input id="weight" type="number" placeholder="75" min={20} max={300} value={formData.weight} onChange={(e) => setFormData(prev => ({ ...prev, weight: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm font-medium">BMI (auto-calculated)</Label>
                <div className="mt-1 h-10 rounded-md border bg-muted/50 flex items-center px-3 gap-2">
                  <span className="text-sm font-semibold">{bmi}</span>
                  {bmiCategory && (
                    <span className={`text-xs px-2 py-0.5 rounded-full ${bmiCategory === 'Normal' ? 'bg-green-100 text-green-700' : bmiCategory === 'Underweight' ? 'bg-blue-100 text-blue-700' : bmiCategory === 'Overweight' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{bmiCategory}</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <Separator className="bg-border/30" />

          {/* Medical History */}
          <div>
            <h3 className="font-serif text-base font-semibold mb-4 flex items-center gap-2">
              <FiHeart className="w-4 h-4 text-primary" /> Medical History
            </h3>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium mb-3 block">Pre-existing Conditions</Label>
                <div className="flex flex-wrap gap-4">
                  {CONDITIONS_LIST.map(cond => (
                    <div key={cond} className="flex items-center gap-2">
                      <Checkbox id={`cond-${cond}`} checked={formData.conditions.includes(cond)} onCheckedChange={() => handleConditionToggle(cond)} disabled={formData.conditions.includes('None')} />
                      <Label htmlFor={`cond-${cond}`} className="text-sm cursor-pointer">{cond}</Label>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <Checkbox id="cond-none" checked={formData.conditions.includes('None')} onCheckedChange={() => handleConditionToggle('None')} />
                    <Label htmlFor="cond-none" className="text-sm cursor-pointer">None</Label>
                  </div>
                </div>
              </div>
              <div>
                <Label htmlFor="familyHistory" className="text-sm font-medium">Family Medical History</Label>
                <Textarea id="familyHistory" placeholder="Describe any relevant family medical history (e.g., parental diabetes, heart disease, cancer)..." value={formData.familyHistory} onChange={(e) => setFormData(prev => ({ ...prev, familyHistory: e.target.value }))} className="mt-1" rows={3} />
              </div>
            </div>
          </div>

          <Separator className="bg-border/30" />

          {/* Lifestyle */}
          <div>
            <h3 className="font-serif text-base font-semibold mb-4 flex items-center gap-2">
              <FiShield className="w-4 h-4 text-primary" /> Lifestyle
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Smoking Status *</Label>
                <Select value={formData.smokingStatus} onValueChange={(val) => setFormData(prev => ({ ...prev, smokingStatus: val }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select status" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="never">Never</SelectItem>
                    <SelectItem value="former">Former</SelectItem>
                    <SelectItem value="current">Current</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Alcohol Consumption *</Label>
                <Select value={formData.alcoholConsumption} onValueChange={(val) => setFormData(prev => ({ ...prev, alcoholConsumption: val }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select level" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="occasional">Occasional</SelectItem>
                    <SelectItem value="regular">Regular</SelectItem>
                    <SelectItem value="heavy">Heavy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 flex items-start gap-2">
              <FiAlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button onClick={onSubmit} disabled={loading || !isFormValid} className="w-full h-12 text-base font-medium">
            {loading ? (
              <span className="flex items-center gap-2"><FiLoader className="w-5 h-5 animate-spin" /> Analyzing your health profile...</span>
            ) : (
              <span className="flex items-center gap-2"><FiActivity className="w-5 h-5" /> Screen My Health</span>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

// ─── Step 2: Screening Result ───
function ScreeningResultView({
  data,
  onContinue,
}: {
  data: ScreeningResult
  onContinue: () => void
}) {
  const isPhysical = data?.routing_decision === 'physical'
  const riskFactors = Array.isArray(data?.risk_factors) ? data.risk_factors : []

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Routing Badge */}
      <Card className={`border-2 ${isPhysical ? 'border-amber-400 bg-amber-50/50' : 'border-green-400 bg-green-50/50'}`}>
        <CardContent className="p-6 flex items-center gap-4">
          <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${isPhysical ? 'bg-amber-100' : 'bg-green-100'}`}>
            {isPhysical ? <FiAlertTriangle className="w-7 h-7 text-amber-600" /> : <FiPhone className="w-7 h-7 text-green-600" />}
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold">{isPhysical ? 'Physical Medical Checkup Required' : 'Tele Medical Checkup Recommended'}</h3>
            <p className="text-sm text-muted-foreground mt-1">{data?.routing_reason ?? ''}</p>
          </div>
        </CardContent>
      </Card>

      {/* Applicant Name */}
      {data?.applicant_name && (
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <FiUser className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Applicant</p>
              <p className="font-medium">{data.applicant_name}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Risk Assessment */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <FiActivity className="w-5 h-5 text-primary" /> Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium ${getRiskColor(data?.risk_level ?? '')}`}>
              Risk Level: {(data?.risk_level ?? 'Unknown').replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Risk Score</span>
              <span className="text-sm font-semibold">{data?.risk_score ?? 0} / 100</span>
            </div>
            <Progress value={data?.risk_score ?? 0} className="h-3" />
          </div>
        </CardContent>
      </Card>

      {/* Risk Factors */}
      {riskFactors.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FiAlertTriangle className="w-5 h-5 text-amber-600" /> Risk Factors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {riskFactors.map((factor, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  {factor}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Health Summary */}
      {data?.health_summary && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FiFileText className="w-5 h-5 text-primary" /> Health Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {renderMarkdown(data.health_summary)}
          </CardContent>
        </Card>
      )}

      <Button onClick={onContinue} className="w-full h-12 text-base font-medium">
        <span className="flex items-center gap-2">Continue to Checkup <FiArrowRight className="w-5 h-5" /></span>
      </Button>
    </div>
  )
}

// ─── Step 3A: Physical Checkup (File Upload) ───
function PhysicalCheckupView({
  uploadedFiles,
  setUploadedFiles,
  assetIds,
  setAssetIds,
  uploading,
  setUploading,
  uploadError,
  setUploadError,
  onCalculatePolicy,
  policyLoading,
  policyError,
}: {
  uploadedFiles: File[]
  setUploadedFiles: React.Dispatch<React.SetStateAction<File[]>>
  assetIds: string[]
  setAssetIds: React.Dispatch<React.SetStateAction<string[]>>
  uploading: boolean
  setUploading: React.Dispatch<React.SetStateAction<boolean>>
  uploadError: string | null
  setUploadError: React.Dispatch<React.SetStateAction<string | null>>
  onCalculatePolicy: () => void
  policyLoading: boolean
  policyError: string | null
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)

  const validateAndUpload = async (files: FileList | File[]) => {
    const fileArr = Array.from(files)
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg']
    const maxSize = 10 * 1024 * 1024

    for (const f of fileArr) {
      if (!allowed.includes(f.type)) {
        setUploadError(`Invalid file type: ${f.name}. Only PDF, JPG, PNG allowed.`)
        return
      }
      if (f.size > maxSize) {
        setUploadError(`File too large: ${f.name}. Maximum 10MB allowed.`)
        return
      }
    }

    setUploadError(null)
    setUploading(true)
    try {
      const result = await uploadFiles(fileArr)
      if (result.success) {
        setUploadedFiles(prev => [...prev, ...fileArr])
        setAssetIds(prev => [...prev, ...result.asset_ids])
      } else {
        setUploadError(result.error ?? 'Upload failed. Please try again.')
      }
    } catch {
      setUploadError('Upload failed. Please try again.')
    }
    setUploading(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files.length > 0) {
      validateAndUpload(e.dataTransfer.files)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
              <FiUploadCloud className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <CardTitle className="font-serif text-xl">Physical Medical Report Upload</CardTitle>
              <CardDescription>Upload your medical examination report (PDF, JPG, or PNG, max 10MB).</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div onDragOver={(e) => { e.preventDefault(); setDragActive(true) }} onDragLeave={() => setDragActive(false)} onDrop={handleDrop} onClick={() => fileInputRef.current?.click()} className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-all duration-200 ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30'}`}>
            <FiUploadCloud className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="font-medium text-sm">Drag and drop your files here</p>
            <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
            <p className="text-xs text-muted-foreground mt-3">Accepted: PDF, JPG, PNG (max 10MB)</p>
            <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple className="hidden" onChange={(e) => { if (e.target.files && e.target.files.length > 0) validateAndUpload(e.target.files) }} />
          </div>

          {uploading && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <FiLoader className="w-4 h-4 animate-spin" /> Uploading files...
            </div>
          )}

          {uploadedFiles.length > 0 && (
            <div className="mt-4 space-y-2">
              {uploadedFiles.map((f, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-md bg-muted/50 border">
                  <FiFileText className="w-5 h-5 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{f.name}</p>
                    <p className="text-xs text-muted-foreground">{(f.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <FiCheckCircle className="w-5 h-5 text-green-600 shrink-0" />
                </div>
              ))}
            </div>
          )}

          {uploadError && (
            <div className="mt-4 p-3 rounded-md bg-destructive/10 border border-destructive/20 flex items-start gap-2">
              <FiAlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{uploadError}</p>
            </div>
          )}

          {policyError && (
            <div className="mt-4 p-3 rounded-md bg-destructive/10 border border-destructive/20 flex items-start gap-2">
              <FiAlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{policyError}</p>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button onClick={onCalculatePolicy} disabled={assetIds.length === 0 || policyLoading} className="w-full h-12 text-base font-medium">
            {policyLoading ? (
              <span className="flex items-center gap-2"><FiLoader className="w-5 h-5 animate-spin" /> Calculating policy...</span>
            ) : (
              <span className="flex items-center gap-2"><FiDollarSign className="w-5 h-5" /> Calculate Policy</span>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

// ─── Step 3B: Tele Medical Voice Checkup ───
function TeleMedicalCheckupView({
  onCalculatePolicy,
  policyLoading,
  policyError,
  transcriptLines,
  setTranscriptLines,
  voiceCompleted,
  setVoiceCompleted,
  manualTranscript,
  setManualTranscript,
}: {
  onCalculatePolicy: () => void
  policyLoading: boolean
  policyError: string | null
  transcriptLines: Array<{ role: string; text: string }>
  setTranscriptLines: React.Dispatch<React.SetStateAction<Array<{ role: string; text: string }>>>
  voiceCompleted: boolean
  setVoiceCompleted: React.Dispatch<React.SetStateAction<boolean>>
  manualTranscript: string
  setManualTranscript: React.Dispatch<React.SetStateAction<string>>
}) {
  const [isVoiceActive, setIsVoiceActive] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const isMutedRef = useRef(false)
  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const nextPlayTimeRef = useRef(0)
  const playbackContextRef = useRef<AudioContext | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [transcriptLines])

  const toggleMute = () => {
    const newMuted = !isMuted
    setIsMuted(newMuted)
    isMutedRef.current = newMuted
  }

  const startVoiceCall = async () => {
    setIsConnecting(true)
    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID }),
      })
      const sessionData = await res.json()
      const wsUrl = sessionData?.wsUrl
      const sampleRate = sessionData?.audioConfig?.sampleRate || 24000

      if (!wsUrl) {
        setIsConnecting(false)
        return
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate, channelCount: 1, echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = stream

      const audioCtx = new AudioContext({ sampleRate })
      audioContextRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)

      const silentGain = audioCtx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(audioCtx.destination)

      const processor = audioCtx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor
      source.connect(processor)
      processor.connect(silentGain)

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      const playbackCtx = new AudioContext({ sampleRate })
      playbackContextRef.current = playbackCtx
      nextPlayTimeRef.current = playbackCtx.currentTime

      ws.onopen = () => {
        setIsConnecting(false)
        setIsVoiceActive(true)

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return
          if (isMutedRef.current) return
          const inputData = e.inputBuffer.getChannelData(0)
          const pcm16 = new Int16Array(inputData.length)
          for (let i = 0; i < inputData.length; i++) {
            const s = Math.max(-1, Math.min(1, inputData[i]))
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
          }
          const base64 = btoa(String.fromCharCode(...new Uint8Array(pcm16.buffer)))
          ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio) {
            const raw = atob(msg.audio)
            const bytes = new Uint8Array(raw.length)
            for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768

            const buffer = playbackCtx.createBuffer(1, float32.length, sampleRate)
            buffer.getChannelData(0).set(float32)
            const bufferSource = playbackCtx.createBufferSource()
            bufferSource.buffer = buffer
            bufferSource.connect(playbackCtx.destination)

            const now = playbackCtx.currentTime
            const startTime = Math.max(now, nextPlayTimeRef.current)
            bufferSource.start(startTime)
            nextPlayTimeRef.current = startTime + buffer.duration
          } else if (msg.type === 'transcript') {
            setTranscriptLines(prev => [...prev, { role: msg.role || 'agent', text: msg.text || msg.content || '' }])
          } else if (msg.type === 'clear') {
            // Agent interrupted
          } else if (msg.type === 'error') {
            console.error('Voice error:', msg)
          }
        } catch {
          // parse error
        }
      }

      ws.onclose = () => {
        setIsVoiceActive(false)
        setVoiceCompleted(true)
        nextPlayTimeRef.current = 0
      }

      ws.onerror = () => {
        setIsVoiceActive(false)
        setIsConnecting(false)
      }
    } catch (err) {
      setIsConnecting(false)
      console.error('Voice setup error:', err)
    }
  }

  const stopVoiceCall = () => {
    if (processorRef.current) processorRef.current.disconnect()
    if (audioContextRef.current) audioContextRef.current.close()
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    if (wsRef.current) wsRef.current.close()
    if (playbackContextRef.current) playbackContextRef.current.close()
    setIsVoiceActive(false)
    setVoiceCompleted(true)
    nextPlayTimeRef.current = 0
  }

  const hasTranscript = transcriptLines.length > 0 || manualTranscript.trim().length > 0
  const canCalculate = voiceCompleted && hasTranscript

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <FiPhone className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <CardTitle className="font-serif text-xl">Tele Medical Checkup</CardTitle>
              <CardDescription>Start a voice call with our medical AI to complete your health assessment.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Voice Controls */}
          <div className="flex items-center justify-center gap-4">
            {!isVoiceActive && !voiceCompleted && (
              <Button onClick={startVoiceCall} disabled={isConnecting} size="lg" className="h-14 px-8 text-base">
                {isConnecting ? (
                  <span className="flex items-center gap-2"><FiLoader className="w-5 h-5 animate-spin" /> Connecting...</span>
                ) : (
                  <span className="flex items-center gap-2"><FiMic className="w-5 h-5" /> Start Tele Medical Checkup</span>
                )}
              </Button>
            )}
            {isVoiceActive && (
              <div className="flex items-center gap-3">
                <Button onClick={toggleMute} variant={isMuted ? 'destructive' : 'outline'} size="lg">
                  {isMuted ? <FiMicOff className="w-5 h-5" /> : <FiMic className="w-5 h-5" />}
                </Button>
                <Button onClick={stopVoiceCall} variant="destructive" size="lg" className="h-14 px-8">
                  <span className="flex items-center gap-2"><FiX className="w-5 h-5" /> End Call</span>
                </Button>
              </div>
            )}
            {voiceCompleted && !isVoiceActive && (
              <div className="flex items-center gap-2 text-green-600">
                <FiCheckCircle className="w-5 h-5" />
                <span className="text-sm font-medium">Call Completed</span>
              </div>
            )}
          </div>

          {/* Active Call Indicator */}
          {isVoiceActive && (
            <div className="flex items-center justify-center gap-3 py-4">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <div className="w-2 h-3 rounded-full bg-green-500 animate-pulse" />
                <div className="w-2 h-5 rounded-full bg-green-500 animate-pulse" />
                <div className="w-2 h-7 rounded-full bg-green-500 animate-pulse" />
                <div className="w-2 h-5 rounded-full bg-green-500 animate-pulse" />
                <div className="w-2 h-3 rounded-full bg-green-500 animate-pulse" />
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              </div>
              <span className="text-sm text-green-600 font-medium">Call in progress...</span>
            </div>
          )}

          {/* Transcript */}
          {transcriptLines.length > 0 && (
            <div className="border rounded-lg">
              <div className="px-4 py-2 border-b bg-muted/30">
                <h4 className="text-sm font-medium">Transcript</h4>
              </div>
              <div ref={scrollRef} className="h-60 overflow-y-auto p-4 space-y-3">
                {transcriptLines.map((line, i) => (
                  <div key={i} className={`flex gap-2 ${line.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${line.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                      <p className="text-[10px] opacity-70 mb-0.5 uppercase font-medium">{line.role === 'user' ? 'You' : 'Medical Agent'}</p>
                      {line.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Manual Transcript */}
          <div>
            <Label htmlFor="manualTranscript" className="text-sm font-medium">Manual Transcript / Notes (optional)</Label>
            <Textarea id="manualTranscript" placeholder="If the voice call did not work, type a summary of your medical checkup notes here..." value={manualTranscript} onChange={(e) => setManualTranscript(e.target.value)} className="mt-1" rows={4} />
            {!voiceCompleted && manualTranscript.trim().length > 0 && (
              <Button variant="outline" className="mt-2" onClick={() => setVoiceCompleted(true)}>
                <span className="flex items-center gap-2"><FiCheck className="w-4 h-4" /> Mark Checkup as Complete</span>
              </Button>
            )}
          </div>

          {policyError && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 flex items-start gap-2">
              <FiAlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{policyError}</p>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button onClick={onCalculatePolicy} disabled={!canCalculate || policyLoading} className="w-full h-12 text-base font-medium">
            {policyLoading ? (
              <span className="flex items-center gap-2"><FiLoader className="w-5 h-5 animate-spin" /> Calculating policy...</span>
            ) : (
              <span className="flex items-center gap-2"><FiDollarSign className="w-5 h-5" /> Calculate Policy</span>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

// ─── Step 4: Policy Recommendation ───
function PolicyRecommendationView({
  data,
  formData,
  screeningData,
  onStartOver,
}: {
  data: PolicyResult
  formData: HealthFormData
  screeningData: ScreeningResult | null
  onStartOver: () => void
}) {
  const breakdownItems = Array.isArray(data?.premium_breakdown) ? data.premium_breakdown : []
  const exclusionItems = Array.isArray(data?.exclusions) ? data.exclusions : []
  const recommendationItems = Array.isArray(data?.recommendations) ? data.recommendations : []

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Coverage Headline */}
      <Card className="border-2 border-primary/30 bg-primary/5">
        <CardContent className="p-8 text-center">
          <p className="text-sm text-muted-foreground mb-2 uppercase tracking-wider font-medium">Recommended Coverage</p>
          <p className="font-serif text-4xl font-bold text-primary">{currencyFmt.format(data?.recommended_coverage ?? 0)}</p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <Badge className={`${getTierColor(data?.policy_tier ?? '')} text-sm px-3 py-1`}>
              {data?.policy_tier ?? 'Standard'} Tier
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Premiums */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Monthly Premium</p>
            <p className="font-serif text-2xl font-bold">{currencyFmt.format(data?.monthly_premium ?? 0)}</p>
            <p className="text-xs text-muted-foreground mt-1">per month</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Annual Premium</p>
            <p className="font-serif text-2xl font-bold">{currencyFmt.format(data?.annual_premium ?? 0)}</p>
            <p className="text-xs text-muted-foreground mt-1">per year</p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Assessment */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="font-serif text-lg flex items-center gap-2">
            <FiActivity className="w-5 h-5 text-primary" /> Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge className={`${getRiskColor(data?.risk_category ?? '')} px-3 py-1`}>
              {data?.risk_category ?? 'Unknown'}
            </Badge>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Risk Score</span>
              <span className="text-sm font-semibold">{data?.risk_score ?? 0} / 100</span>
            </div>
            <Progress value={data?.risk_score ?? 0} className="h-3" />
          </div>
        </CardContent>
      </Card>

      {/* Premium Breakdown Table */}
      {breakdownItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FiDollarSign className="w-5 h-5 text-primary" /> Premium Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Factor</TableHead>
                  <TableHead>Impact</TableHead>
                  <TableHead className="text-right">Adjustment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {breakdownItems.map((item, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium text-sm">{item?.factor ?? ''}</TableCell>
                    <TableCell className="text-sm">{item?.impact ?? ''}</TableCell>
                    <TableCell className="text-right text-sm font-semibold">{item?.adjustment ?? ''}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Assessment Summary */}
      {data?.assessment_summary && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FiFileText className="w-5 h-5 text-primary" /> Assessment Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {renderMarkdown(data.assessment_summary)}
          </CardContent>
        </Card>
      )}

      {/* Exclusions */}
      {exclusionItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FiAlertTriangle className="w-5 h-5 text-amber-600" /> Exclusions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {exclusionItems.map((ex, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <FiX className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  {ex}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendationItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-lg flex items-center gap-2">
              <FiCheckCircle className="w-5 h-5 text-green-600" /> Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {recommendationItems.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <FiCheckCircle className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                  {rec}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Collapsible Health Data Used */}
      <Accordion type="single" collapsible>
        <AccordionItem value="health-data" className="border rounded-lg px-4">
          <AccordionTrigger className="text-sm font-medium">
            <span className="flex items-center gap-2"><FiFileText className="w-4 h-4" /> View Health Data Used</span>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Name:</span> {formData.name}</div>
                <div><span className="text-muted-foreground">Age:</span> {formData.age}</div>
                <div><span className="text-muted-foreground">Gender:</span> {formData.gender}</div>
                <div><span className="text-muted-foreground">BMI:</span> {calcBMI(formData.height, formData.weight)}</div>
                <div><span className="text-muted-foreground">Height:</span> {formData.height} cm</div>
                <div><span className="text-muted-foreground">Weight:</span> {formData.weight} kg</div>
                <div><span className="text-muted-foreground">Smoking:</span> {formData.smokingStatus}</div>
                <div><span className="text-muted-foreground">Alcohol:</span> {formData.alcoholConsumption}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Conditions:</span> {formData.conditions.length > 0 ? formData.conditions.join(', ') : 'None'}
              </div>
              {formData.familyHistory && (
                <div>
                  <span className="text-muted-foreground">Family History:</span> {formData.familyHistory}
                </div>
              )}
              {screeningData && (
                <div>
                  <span className="text-muted-foreground">Routing:</span> {screeningData.routing_decision} | <span className="text-muted-foreground">Risk Level:</span> {screeningData.risk_level} | <span className="text-muted-foreground">Risk Score:</span> {screeningData.risk_score}
                </div>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={onStartOver} variant="outline" className="flex-1 h-12">
          <span className="flex items-center gap-2"><FiRefreshCw className="w-4 h-4" /> Start Over</span>
        </Button>
        <Button className="flex-1 h-12" disabled>
          <span className="flex items-center gap-2"><FiArrowRight className="w-4 h-4" /> Proceed to Purchase</span>
        </Button>
      </div>
    </div>
  )
}

// ─── Loading Skeleton ───
function LoadingSkeleton({ message }: { message: string }) {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardContent className="p-8">
          <div className="flex flex-col items-center gap-4">
            <FiLoader className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm font-medium text-muted-foreground">{message}</p>
          </div>
          <div className="mt-6 space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-20 w-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
            <Skeleton className="h-4 w-2/3" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── Agent Status Panel ───
function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: HEALTH_AGENT_ID, name: 'Health Screening Agent', purpose: 'Evaluates health risk and determines checkup routing' },
    { id: VOICE_AGENT_ID, name: 'Tele Medical Voice Agent', purpose: 'Conducts voice-based medical health interview' },
    { id: POLICY_AGENT_ID, name: 'Policy Calculation Agent', purpose: 'Calculates coverage, premiums, and policy terms' },
  ]

  return (
    <Card className="border-primary/10">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <FiShield className="w-3.5 h-3.5" /> Powered by AI Agents
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0">
        <div className="space-y-2">
          {agents.map(agent => (
            <div key={agent.id} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
              <div className="min-w-0">
                <p className={`text-xs font-medium truncate ${activeAgentId === agent.id ? 'text-primary' : 'text-foreground'}`}>{agent.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───
export default function Page() {
  const [currentStep, setCurrentStep] = useState(1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)

  const [formData, setFormData] = useState<HealthFormData>({
    name: '', age: '', gender: '', height: '', weight: '',
    conditions: [], familyHistory: '', smokingStatus: '', alcoholConsumption: '',
  })
  const [screeningLoading, setScreeningLoading] = useState(false)
  const [screeningError, setScreeningError] = useState<string | null>(null)
  const [screeningResult, setScreeningResult] = useState<ScreeningResult | null>(null)

  const [uploadedFiles, setUploadedFiles] = useState<File[]>([])
  const [assetIds, setAssetIds] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [transcriptLines, setTranscriptLines] = useState<Array<{ role: string; text: string }>>([])
  const [voiceCompleted, setVoiceCompleted] = useState(false)
  const [manualTranscript, setManualTranscript] = useState('')
  const [policyLoading, setPolicyLoading] = useState(false)
  const [policyError, setPolicyError] = useState<string | null>(null)
  const [policyResult, setPolicyResult] = useState<PolicyResult | null>(null)

  // Toggle sample data
  useEffect(() => {
    if (showSampleData) {
      setFormData(SAMPLE_FORM)
      setScreeningResult(SAMPLE_SCREENING)
      setPolicyResult(SAMPLE_POLICY)
      setCompletedSteps([1, 2, 3])
      setCurrentStep(4)
      setVoiceCompleted(true)
      setTranscriptLines([
        { role: 'agent', text: 'Hello James, I will be conducting your tele medical checkup today. Let me start by asking about your blood pressure readings.' },
        { role: 'user', text: 'My last reading was 135 over 85, taken about a week ago.' },
        { role: 'agent', text: 'Thank you. Are you currently taking any medication for your hypertension?' },
        { role: 'user', text: 'Yes, I take lisinopril 10mg daily. It has been keeping my blood pressure relatively stable.' },
        { role: 'agent', text: 'Good to know. Do you experience any symptoms like headaches, dizziness, or chest pain?' },
        { role: 'user', text: 'No, I have not had any of those symptoms.' },
      ])
    } else {
      setFormData({ name: '', age: '', gender: '', height: '', weight: '', conditions: [], familyHistory: '', smokingStatus: '', alcoholConsumption: '' })
      setScreeningResult(null)
      setPolicyResult(null)
      setCompletedSteps([])
      setCurrentStep(1)
      setVoiceCompleted(false)
      setTranscriptLines([])
      setUploadedFiles([])
      setAssetIds([])
      setManualTranscript('')
      setScreeningError(null)
      setPolicyError(null)
      setUploadError(null)
    }
  }, [showSampleData])

  const handleScreenHealth = async () => {
    setScreeningLoading(true)
    setScreeningError(null)
    setActiveAgentId(HEALTH_AGENT_ID)

    const bmi = calcBMI(formData.height, formData.weight)
    const conditions = formData.conditions.includes('None') ? 'None' : formData.conditions.join(', ')

    const message = `Please evaluate the following health profile for insurance underwriting:
Name: ${formData.name}
Age: ${formData.age}
Gender: ${formData.gender}
Height: ${formData.height} cm
Weight: ${formData.weight} kg
BMI: ${bmi}
Pre-existing conditions: ${conditions || 'None'}
Family medical history: ${formData.familyHistory || 'None reported'}
Smoking status: ${formData.smokingStatus}
Alcohol consumption: ${formData.alcoholConsumption}`

    try {
      const result = await callAIAgent(message, HEALTH_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        setScreeningResult({
          routing_decision: data?.routing_decision ?? 'telemedical',
          risk_level: data?.risk_level ?? 'moderate',
          risk_score: data?.risk_score ?? 0,
          routing_reason: data?.routing_reason ?? '',
          risk_factors: Array.isArray(data?.risk_factors) ? data.risk_factors : [],
          health_summary: data?.health_summary ?? '',
          applicant_name: data?.applicant_name ?? formData.name,
        })
        setCompletedSteps(prev => [...prev.filter(s => s !== 1), 1])
        setCurrentStep(2)
      } else {
        setScreeningError(result?.error ?? 'Health screening failed. Please try again.')
      }
    } catch {
      setScreeningError('An unexpected error occurred. Please try again.')
    }
    setScreeningLoading(false)
    setActiveAgentId(null)
  }

  const handleContinueToCheckup = () => {
    setCompletedSteps(prev => [...prev.filter(s => s !== 2), 2])
    setCurrentStep(3)
  }

  const handleCalculatePolicy = async () => {
    setPolicyLoading(true)
    setPolicyError(null)
    setActiveAgentId(POLICY_AGENT_ID)

    const bmi = calcBMI(formData.height, formData.weight)
    const conditions = formData.conditions.includes('None') ? 'None' : formData.conditions.join(', ')
    const isPhysical = screeningResult?.routing_decision === 'physical'

    let checkupInfo = ''
    if (isPhysical) {
      checkupInfo = `Medical checkup type: Physical (medical report uploaded, asset IDs: ${assetIds.join(', ')})`
    } else {
      const transcriptText = transcriptLines.map(l => `${l.role}: ${l.text}`).join('\n')
      const manualText = manualTranscript.trim()
      checkupInfo = `Medical checkup type: Tele Medical\nTranscript:\n${transcriptText}${manualText ? `\nAdditional notes: ${manualText}` : ''}`
    }

    const message = `Calculate insurance policy based on the following comprehensive health assessment:

Applicant Health Profile:
Name: ${formData.name}
Age: ${formData.age}
Gender: ${formData.gender}
Height: ${formData.height} cm
Weight: ${formData.weight} kg
BMI: ${bmi}
Pre-existing conditions: ${conditions || 'None'}
Family medical history: ${formData.familyHistory || 'None reported'}
Smoking status: ${formData.smokingStatus}
Alcohol consumption: ${formData.alcoholConsumption}

Screening Results:
Risk Level: ${screeningResult?.risk_level ?? 'unknown'}
Risk Score: ${screeningResult?.risk_score ?? 0}
Risk Factors: ${Array.isArray(screeningResult?.risk_factors) ? screeningResult.risk_factors.join(', ') : 'None'}

${checkupInfo}`

    try {
      const options = isPhysical && assetIds.length > 0 ? { assets: assetIds } : undefined
      const result = await callAIAgent(message, POLICY_AGENT_ID, options)
      if (result.success) {
        const data = result?.response?.result
        setPolicyResult({
          recommended_coverage: data?.recommended_coverage ?? 0,
          annual_premium: data?.annual_premium ?? 0,
          monthly_premium: data?.monthly_premium ?? 0,
          risk_category: data?.risk_category ?? '',
          risk_score: data?.risk_score ?? 0,
          premium_breakdown: Array.isArray(data?.premium_breakdown) ? data.premium_breakdown : [],
          assessment_summary: data?.assessment_summary ?? '',
          policy_tier: data?.policy_tier ?? 'Standard',
          exclusions: Array.isArray(data?.exclusions) ? data.exclusions : [],
          recommendations: Array.isArray(data?.recommendations) ? data.recommendations : [],
        })
        setCompletedSteps(prev => [...prev.filter(s => s !== 3), 3])
        setCurrentStep(4)
      } else {
        setPolicyError(result?.error ?? 'Policy calculation failed. Please try again.')
      }
    } catch {
      setPolicyError('An unexpected error occurred. Please try again.')
    }
    setPolicyLoading(false)
    setActiveAgentId(null)
  }

  const handleStartOver = () => {
    setShowSampleData(false)
    setFormData({ name: '', age: '', gender: '', height: '', weight: '', conditions: [], familyHistory: '', smokingStatus: '', alcoholConsumption: '' })
    setScreeningResult(null)
    setPolicyResult(null)
    setCompletedSteps([])
    setCurrentStep(1)
    setVoiceCompleted(false)
    setTranscriptLines([])
    setUploadedFiles([])
    setAssetIds([])
    setManualTranscript('')
    setScreeningError(null)
    setPolicyError(null)
    setUploadError(null)
    setActiveAgentId(null)
  }

  const renderStepContent = () => {
    if (screeningLoading) {
      return <LoadingSkeleton message="Analyzing your health profile..." />
    }
    if (policyLoading && currentStep === 3) {
      return <LoadingSkeleton message="Calculating your policy recommendation..." />
    }

    switch (currentStep) {
      case 1:
        return (
          <HealthDetailsForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleScreenHealth}
            loading={screeningLoading}
            error={screeningError}
          />
        )
      case 2:
        return screeningResult ? (
          <ScreeningResultView data={screeningResult} onContinue={handleContinueToCheckup} />
        ) : null
      case 3: {
        const isPhysical = screeningResult?.routing_decision === 'physical'
        if (isPhysical) {
          return (
            <PhysicalCheckupView
              uploadedFiles={uploadedFiles}
              setUploadedFiles={setUploadedFiles}
              assetIds={assetIds}
              setAssetIds={setAssetIds}
              uploading={uploading}
              setUploading={setUploading}
              uploadError={uploadError}
              setUploadError={setUploadError}
              onCalculatePolicy={handleCalculatePolicy}
              policyLoading={policyLoading}
              policyError={policyError}
            />
          )
        }
        return (
          <TeleMedicalCheckupView
            onCalculatePolicy={handleCalculatePolicy}
            policyLoading={policyLoading}
            policyError={policyError}
            transcriptLines={transcriptLines}
            setTranscriptLines={setTranscriptLines}
            voiceCompleted={voiceCompleted}
            setVoiceCompleted={setVoiceCompleted}
            manualTranscript={manualTranscript}
            setManualTranscript={setManualTranscript}
          />
        )
      }
      case 4:
        return policyResult ? (
          <PolicyRecommendationView
            data={policyResult}
            formData={formData}
            screeningData={screeningResult}
            onStartOver={handleStartOver}
          />
        ) : null
      default:
        return null
    }
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Header */}
        <header className="border-b border-primary/15 bg-card">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <FiShield className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-serif text-xl font-semibold tracking-tight">InsureScreen</h1>
                <p className="text-xs text-muted-foreground tracking-wide">Intelligent Insurance Underwriting</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none hidden sm:inline">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
          </div>
        </header>

        {/* Mobile Stepper */}
        <div className="md:hidden border-b border-primary/10 bg-card px-4 py-3">
          <MobileStepper currentStep={currentStep} completedSteps={completedSteps} />
        </div>

        {/* Main Layout */}
        <div className="max-w-7xl mx-auto flex min-h-[calc(100vh-73px)]">
          {/* Sidebar - Desktop */}
          <aside className="hidden md:flex flex-col w-64 shrink-0 border-r border-primary/10 bg-card/50">
            <div className="p-6 pt-8">
              <ProgressSidebar currentStep={currentStep} completedSteps={completedSteps} />
            </div>
            <div className="mt-auto p-4">
              <AgentStatusPanel activeAgentId={activeAgentId} />
            </div>
          </aside>

          {/* Content Area */}
          <main className="flex-1 min-w-0 overflow-y-auto">
            <div className="p-4 sm:p-6 lg:p-8 pb-24">
              {renderStepContent()}
            </div>
          </main>
        </div>

        {/* Mobile Agent Status */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-primary/10 px-4 py-2 z-50">
          <div className="flex items-center gap-3 overflow-x-auto">
            {[
              { id: HEALTH_AGENT_ID, name: 'Screening' },
              { id: VOICE_AGENT_ID, name: 'Voice Medical' },
              { id: POLICY_AGENT_ID, name: 'Policy Calc' },
            ].map(agent => (
              <div key={agent.id} className="flex items-center gap-1.5 shrink-0">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className={`text-[10px] ${activeAgentId === agent.id ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{agent.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
