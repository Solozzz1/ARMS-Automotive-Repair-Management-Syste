import { z } from 'zod'

export const billingDocumentFormatSchema = z.enum(['html', 'pdf'], {
  message: 'Document format must be html or pdf',
})
