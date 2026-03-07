import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowLeft, Check, AlertTriangle, Droplets, Heart } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../store/authStore'

const STEPS = ['Medical History', 'Allergies & Conditions', 'Emergency Contact']

export default function PatientOnboarding() {
  const navigate = useNavigate()
  const { user, updateProfile } = useAuthStore()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    bloodGroup: '', existingConditions: [], currentMeds: '',
    allergies: [], allergyOther: '',
    emergencyName: '', emergencyPhone: '', emergencyRelation: '',
    smokingHabit: 'no', alcoholHabit: 'no', pregnancyStatus: 'no',
  })

  const update = (field, val) => setForm(prev => ({ ...prev, [field]: val }))

  const toggleCondition = (c) => {
    setForm(prev => ({
      ...prev,
      existingConditions: prev.existingConditions.includes(c)
        ? prev.existingConditions.filter(x => x !== c)
        : [...prev.existingConditions, c]
    }))
  }

  const toggleAllergy = (a) => {
    setForm(prev => ({
      ...prev,
      allergies: prev.allergies.includes(a)
        ? prev.allergies.filter(x => x !== a)
        : [...prev.allergies, a]
    }))
  }

  const handleFinish = async () => {
    if (!user?.id) {
      toast.error('Not logged in')
      return
    }
    setSaving(true)
    try {
      const medicalHistory = JSON.stringify({
        bloodGroup: form.bloodGroup,
        existingConditions: form.existingConditions,
        currentMeds: form.currentMeds,
        allergies: [...form.allergies, form.allergyOther].filter(Boolean),
        smokingHabit: form.smokingHabit,
        alcoholHabit: form.alcoholHabit,
        pregnancyStatus: form.pregnancyStatus,
      })
      const emergencyContact = JSON.stringify({
        name: form.emergencyName,
        phone: form.emergencyPhone,
        relation: form.emergencyRelation,
      })

      const { error } = await supabase.from('patient_profiles').upsert({
        id: user.id,
        blood_group: form.bloodGroup || null,
        medical_history: medicalHistory,
        emergency_contact: emergencyContact,
      })
      if (error) throw error

      await updateProfile({
        blood_group: form.bloodGroup || null,
        medical_history: medicalHistory,
        emergency_contact: emergencyContact,
      })

      toast.success('Profile setup complete!')
      navigate('/patient')
    } catch (err) {
      console.error(err)
      toast.error('Failed to save profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const conditions = ['Diabetes', 'Hypertension', 'Heart Disease', 'Asthma', 'Thyroid Disorder', 'Hepatitis', 'HIV', 'Epilepsy', 'Bleeding Disorder']
  const commonAllergies = ['Penicillin', 'Aspirin', 'Ibuprofen', 'Sulfa Drugs', 'Latex', 'Local Anesthesia']
  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <span className="text-4xl mb-2 block">🦷</span>
          <h1 className="text-2xl font-bold text-text">Complete Your Profile</h1>
          <p className="text-sm text-text-secondary mt-1">This helps us provide better dental care</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                i < step ? 'bg-success text-white' :
                i === step ? 'bg-primary text-white' :
                'bg-gray-200 text-text-muted'
              }`}>
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-12 h-0.5 ${i < step ? 'bg-success' : 'bg-gray-200'}`} />
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-sm font-medium text-text-secondary mb-6">{STEPS[step]}</p>

        <div className="card p-8">
          {/* Step 0: Medical History */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <label className="label flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-danger" /> Blood Group
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {bloodGroups.map(bg => (
                    <button key={bg} type="button" onClick={() => update('bloodGroup', bg)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        form.bloodGroup === bg ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-gray-50'
                      }`}>
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label flex items-center gap-2">
                  <Heart className="w-4 h-4 text-danger" /> Existing Medical Conditions
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {conditions.map(c => (
                    <button key={c} type="button" onClick={() => toggleCondition(c)}
                      className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                        form.existingConditions.includes(c) ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-gray-50'
                      }`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Current Medications</label>
                <textarea value={form.currentMeds} onChange={e => update('currentMeds', e.target.value)}
                  className="input min-h-[80px]" placeholder="List any medications you're currently taking..." />
              </div>

              <div className="grid grid-cols-3 gap-4">
                {[
                  { key: 'smokingHabit', label: 'Smoking' },
                  { key: 'alcoholHabit', label: 'Alcohol' },
                  { key: 'pregnancyStatus', label: 'Pregnant' },
                ].map(h => (
                  <div key={h.key}>
                    <label className="label">{h.label}</label>
                    <select value={form[h.key]} onChange={e => update(h.key, e.target.value)} className="input">
                      <option value="no">No</option>
                      <option value="yes">Yes</option>
                      <option value="former">Former</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Allergies */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="bg-warning/10 border border-warning/30 rounded-lg p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-text">Important: Drug Allergies</p>
                  <p className="text-xs text-text-secondary mt-1">Please accurately report any allergies. This information is critical for safe treatment.</p>
                </div>
              </div>

              <div>
                <label className="label">Known Drug Allergies</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {commonAllergies.map(a => (
                    <button key={a} type="button" onClick={() => toggleAllergy(a)}
                      className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                        form.allergies.includes(a) ? 'border-danger bg-danger/10 text-danger' : 'border-border hover:bg-gray-50'
                      }`}>
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">Other Allergies</label>
                <input value={form.allergyOther} onChange={e => update('allergyOther', e.target.value)}
                  className="input" placeholder="Any other allergies not listed above..." />
              </div>
            </div>
          )}

          {/* Step 2: Emergency Contact */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="label">Emergency Contact Name *</label>
                <input value={form.emergencyName} onChange={e => update('emergencyName', e.target.value)}
                  className="input" placeholder="Contact person name" />
              </div>
              <div>
                <label className="label">Phone *</label>
                <input type="tel" value={form.emergencyPhone} onChange={e => update('emergencyPhone', e.target.value)}
                  className="input" placeholder="+91 9876543210" />
              </div>
              <div>
                <label className="label">Relationship</label>
                <select value={form.emergencyRelation} onChange={e => update('emergencyRelation', e.target.value)} className="input">
                  <option value="">Select</option>
                  <option value="spouse">Spouse</option>
                  <option value="parent">Parent</option>
                  <option value="sibling">Sibling</option>
                  <option value="child">Child</option>
                  <option value="friend">Friend</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
            {step > 0 ? (
              <button onClick={() => setStep(step - 1)} className="btn btn-secondary">
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
            ) : (
              <button onClick={() => navigate('/patient')} className="btn btn-ghost text-sm">
                Skip for now
              </button>
            )}

            {step < STEPS.length - 1 ? (
              <button onClick={() => setStep(step + 1)} className="btn btn-primary">
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleFinish} disabled={saving} className="btn btn-success">
                <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Complete Setup'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
