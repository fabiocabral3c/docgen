import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { prisma } from '../server'
import { buildVariablesFromContent, extractVariables, SYSTEM_VARIABLES } from '../utils/template-parser'
import { requireAuth, requireAdmin } from '../middleware/auth.middleware'

const createTemplateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  content: z.string().min(1),
  companyId: z.string().min(1),
  variables: z
    .array(
      z.object({
        key: z.string(),
        label: z.string(),
        type: z.enum(['text', 'email', 'phone', 'date', 'cpf', 'select', 'textarea']),
        required: z.boolean(),
        options: z.array(z.string()).optional(),
      })
    )
    .optional(),
})

const updateTemplateSchema = createTemplateSchema.partial().omit({ companyId: true })

const DEMO_CONTRACT_CONTENT = `
<div class="document-header">
  <h1>CONTRATO DE PRESTAÇÃO DE SERVIÇOS ESTÉTICOS</h1>
  <p style="color: #6b7280; font-size: 10pt;">Documento gerado em {{data_contrato}}</p>
</div>

<div class="section">
  <h2>1. IDENTIFICAÇÃO DAS PARTES</h2>

  <h3>1.1 CONTRATADA (Clínica)</h3>
  <table>
    <tr>
      <th>Razão Social</th>
      <td>Clínica Estética Demo Ltda.</td>
    </tr>
    <tr>
      <th>CNPJ</th>
      <td>00.000.000/0001-00</td>
    </tr>
    <tr>
      <th>Endereço</th>
      <td>Rua das Flores, 100 – Centro – São Paulo/SP – CEP 01000-000</td>
    </tr>
    <tr>
      <th>Responsável Técnico</th>
      <td>{{nome_profissional}}</td>
    </tr>
  </table>

  <h3>1.2 CONTRATANTE (Paciente)</h3>
  <table>
    <tr>
      <th>Nome Completo</th>
      <td>{{nome_paciente}}</td>
    </tr>
    <tr>
      <th>CPF</th>
      <td>{{cpf_paciente}}</td>
    </tr>
    <tr>
      <th>Data de Nascimento</th>
      <td>{{data_nascimento}}</td>
    </tr>
    <tr>
      <th>Endereço</th>
      <td>{{endereco}}</td>
    </tr>
    <tr>
      <th>Telefone/WhatsApp</th>
      <td>{{telefone}}</td>
    </tr>
    <tr>
      <th>E-mail</th>
      <td>{{email_paciente}}</td>
    </tr>
  </table>
</div>

<div class="section">
  <h2>2. OBJETO DO CONTRATO</h2>
  <p>
    O presente instrumento tem por objeto a prestação de serviços estéticos pela CONTRATADA ao
    CONTRATANTE, conforme especificado abaixo:
  </p>
  <table>
    <tr>
      <th>Procedimento</th>
      <td><strong>{{procedimento}}</strong></td>
    </tr>
    <tr>
      <th>Descrição</th>
      <td>{{descricao_procedimento}}</td>
    </tr>
    <tr>
      <th>Data Agendada</th>
      <td>{{data_procedimento}}</td>
    </tr>
    <tr>
      <th>Profissional Responsável</th>
      <td>{{nome_profissional}}</td>
    </tr>
  </table>
</div>

<div class="section">
  <h2>3. CONDIÇÕES FINANCEIRAS</h2>
  <table>
    <tr>
      <th>Valor Total</th>
      <td><strong>R$ {{valor_total}}</strong></td>
    </tr>
    <tr>
      <th>Forma de Pagamento</th>
      <td>{{forma_pagamento}}</td>
    </tr>
  </table>
  <p>
    O valor acima é referente ao procedimento contratado e inclui todos os materiais e insumos
    necessários para sua realização. Eventuais sessões adicionais serão orçadas separadamente.
  </p>
</div>

<div class="section">
  <h2>4. OBRIGAÇÕES DA CONTRATANTE (PACIENTE)</h2>
  <p>O CONTRATANTE se compromete a:</p>
  <p>
    a) Comparecer às sessões agendadas com pontualidade, devendo comunicar a impossibilidade de
    comparecimento com antecedência mínima de 24 (vinte e quatro) horas;
  </p>
  <p>
    b) Fornecer informações precisas e verdadeiras sobre seu estado de saúde, histórico médico,
    alergias, medicamentos em uso e outros dados relevantes para o procedimento;
  </p>
  <p>
    c) Seguir rigorosamente todas as orientações pré e pós-procedimento fornecidas pela CONTRATADA;
  </p>
  <p>
    d) Comunicar imediatamente qualquer reação adversa, desconforto ou intercorrência relacionada
    ao procedimento realizado;
  </p>
  <p>
    e) Não realizar outros procedimentos estéticos sem informar previamente à CONTRATADA durante o
    período de tratamento;
  </p>
  <p>
    f) Efetuar o pagamento nas condições e prazos acordados.
  </p>
</div>

<div class="section">
  <h2>5. OBRIGAÇÕES DA CONTRATADA (CLÍNICA)</h2>
  <p>A CONTRATADA se compromete a:</p>
  <p>
    a) Realizar os procedimentos contratados com toda a técnica, cuidado e profissionalismo
    necessários, utilizando equipamentos e produtos de qualidade;
  </p>
  <p>
    b) Manter sigilo absoluto sobre as informações pessoais e de saúde do CONTRATANTE, em
    conformidade com a Lei Geral de Proteção de Dados (LGPD – Lei nº 13.709/2018);
  </p>
  <p>
    c) Fornecer todas as orientações necessárias para o correto pós-procedimento;
  </p>
  <p>
    d) Dispor de profissionais qualificados e habilitados para a realização dos procedimentos;
  </p>
  <p>
    e) Manter o ambiente de trabalho em condições de higiene e esterilização adequadas;
  </p>
  <p>
    f) Comunicar ao CONTRATANTE qualquer impossibilidade de realização do procedimento agendado
    com a maior antecedência possível.
  </p>
</div>

<div class="section">
  <h2>6. DECLARAÇÃO DE SAÚDE</h2>
  <p>
    O CONTRATANTE declara, para os devidos fins, que:
  </p>
  <p>
    a) Está em bom estado de saúde geral e não possui contraindicações médicas conhecidas para a
    realização do procedimento contratado;
  </p>
  <p>
    b) Não está gestante ou amamentando (quando aplicável);
  </p>
  <p>
    c) Não possui alergia conhecida aos produtos que serão utilizados;
  </p>
  <p>
    d) Informou à CONTRATADA todos os medicamentos em uso e condições de saúde relevantes;
  </p>
  <p>
    e) Está ciente de que a omissão de informações sobre seu estado de saúde poderá comprometer os
    resultados e eximi a CONTRATADA de qualquer responsabilidade por intercorrências decorrentes
    de tal omissão.
  </p>
</div>

<div class="section">
  <h2>7. TERMO DE CONSENTIMENTO INFORMADO</h2>
  <p>
    O CONTRATANTE declara ter sido devidamente informado pelo profissional responsável sobre:
  </p>
  <p>
    a) A natureza, objetivos e técnica do procedimento a ser realizado;
  </p>
  <p>
    b) Os benefícios esperados e os possíveis riscos inerentes ao procedimento;
  </p>
  <p>
    c) As alternativas de tratamento disponíveis;
  </p>
  <p>
    d) Os cuidados necessários antes e após o procedimento;
  </p>
  <p>
    e) Que os resultados podem variar de acordo com as características individuais de cada paciente
    e que não há garantia de resultado específico.
  </p>
  <p>
    Diante das informações prestadas, o CONTRATANTE consente livremente com a realização do
    procedimento <strong>{{procedimento}}</strong>, assumindo os riscos inerentes ao mesmo após
    ter sido devidamente esclarecido.
  </p>
</div>

<div class="section">
  <h2>8. POLÍTICA DE CANCELAMENTO E REAGENDAMENTO</h2>
  <p>
    8.1 O cancelamento com antecedência mínima de 48 (quarenta e oito) horas não acarretará
    qualquer penalidade ao CONTRATANTE.
  </p>
  <p>
    8.2 O cancelamento com antecedência inferior a 24 (vinte e quatro) horas poderá resultar na
    cobrança de taxa de cancelamento no valor correspondente a 20% (vinte por cento) do valor
    do procedimento.
  </p>
  <p>
    8.3 O não comparecimento sem aviso prévio (no-show) implicará na perda do valor pago a título
    de agendamento, se houver, sem direito a reembolso.
  </p>
  <p>
    8.4 Em caso de cancelamento por iniciativa da CONTRATADA, o CONTRATANTE poderá optar pelo
    reagendamento ou pelo reembolso integral dos valores pagos.
  </p>
</div>

<div class="section">
  <h2>9. DISPOSIÇÕES GERAIS</h2>
  <p>
    9.1 O presente contrato é regido pelas leis brasileiras, em especial pelo Código de Defesa do
    Consumidor (Lei nº 8.078/1990) e pelo Código Civil Brasileiro (Lei nº 10.406/2002).
  </p>
  <p>
    9.2 Fica eleito o foro da Comarca de São Paulo/SP para dirimir quaisquer controvérsias
    oriundas do presente contrato, com renúncia expressa a qualquer outro, por mais privilegiado
    que seja.
  </p>
  <p>
    9.3 As partes declaram ter lido e compreendido todas as cláusulas deste instrumento, concordando
    com seus termos e condições.
  </p>
  <p>
    9.4 Este contrato entra em vigor na data de sua assinatura e terá validade pelo período
    necessário à conclusão dos procedimentos contratados.
  </p>
</div>

<div class="section">
  <p style="text-align: center; margin-top: 30px;">
    São Paulo, {{data_contrato}}.
  </p>
</div>

<div class="signature-block">
  <div style="text-align: center;">
    <div style="border-top: 1px solid #374151; width: 220px; padding-top: 8px; margin-top: 60px;">
      <p style="font-size: 10pt; color: #374151; margin: 0;"><strong>{{nome_paciente}}</strong></p>
      <p style="font-size: 9pt; color: #6b7280; margin: 0;">CPF: {{cpf_paciente}}</p>
      <p style="font-size: 9pt; color: #6b7280; margin: 0;">CONTRATANTE</p>
    </div>
  </div>
  <div style="text-align: center;">
    <div style="border-top: 1px solid #374151; width: 220px; padding-top: 8px; margin-top: 60px;">
      <p style="font-size: 10pt; color: #374151; margin: 0;"><strong>{{nome_profissional}}</strong></p>
      <p style="font-size: 9pt; color: #6b7280; margin: 0;">Clínica Estética Demo Ltda.</p>
      <p style="font-size: 9pt; color: #6b7280; margin: 0;">CONTRATADA</p>
    </div>
  </div>
</div>
`

const DEMO_VARIABLES = [
  { key: 'nome_paciente', label: 'Nome Completo do Paciente', type: 'text' as const, required: true },
  { key: 'cpf_paciente', label: 'CPF do Paciente', type: 'cpf' as const, required: true },
  { key: 'data_nascimento', label: 'Data de Nascimento', type: 'date' as const, required: true },
  { key: 'endereco', label: 'Endereço Completo', type: 'text' as const, required: true },
  { key: 'telefone', label: 'Telefone / WhatsApp', type: 'phone' as const, required: true },
  { key: 'email_paciente', label: 'E-mail do Paciente', type: 'email' as const, required: true },
  { key: 'procedimento', label: 'Procedimento Estético', type: 'text' as const, required: true },
  { key: 'descricao_procedimento', label: 'Descrição do Procedimento', type: 'textarea' as const, required: true },
  { key: 'valor_total', label: 'Valor Total (R$)', type: 'text' as const, required: true },
  { key: 'forma_pagamento', label: 'Forma de Pagamento', type: 'select' as const, required: true, options: ['À vista – Dinheiro', 'À vista – PIX', 'Cartão de Crédito 1x', 'Cartão de Crédito 2x', 'Cartão de Crédito 3x', 'Cartão de Débito', 'Boleto Bancário'] },
  { key: 'data_procedimento', label: 'Data do Procedimento', type: 'date' as const, required: true },
  { key: 'nome_profissional', label: 'Nome do Profissional Responsável', type: 'text' as const, required: true },
  { key: 'data_contrato', label: 'Data do Contrato', type: 'date' as const, required: true },
]

export default async function templatesRoutes(app: FastifyInstance) {
  // GET /templates - list templates for the authenticated user's company
  app.get('/templates', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const templates = await prisma.template.findMany({
        where: {
          isActive: true,
          OR: [
            { companyId: user.companyId },
            { isGlobal: true },
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          company: { select: { id: true, name: true, slug: true } },
          _count: { select: { formLinks: true } },
        },
      })
      return reply.send(templates)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /templates/seed - create demo template for the authenticated company
  app.post('/templates/seed', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const template = await prisma.template.create({
        data: {
          name: 'Contrato de Serviços Estéticos',
          description: 'Contrato padrão para prestação de serviços estéticos com termo de consentimento informado',
          content: DEMO_CONTRACT_CONTENT.trim(),
          variables: JSON.stringify(DEMO_VARIABLES),
          companyId: user.companyId,
        },
      })
      return reply.status(201).send(template)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // POST /templates - create template
  app.post('/templates', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const bodySchema = createTemplateSchema.omit({ companyId: true })
      const body = bodySchema.parse(request.body)
      const variables = body.variables || buildVariablesFromContent(body.content)
      const template = await prisma.template.create({
        data: {
          name: body.name,
          description: body.description,
          content: body.content,
          variables: JSON.stringify(variables),
          companyId: user.companyId,
        },
      })
      return reply.status(201).send(template)
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Validation error', details: err.errors })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /templates/:id - get one template (own or global)
  app.get('/templates/:id', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const template = await prisma.template.findFirst({
        where: { id: (request.params as any).id, OR: [{ companyId: user.companyId }, { isGlobal: true }] },
        include: {
          company: { select: { id: true, name: true, slug: true } },
          _count: { select: { formLinks: true } },
        },
      })
      if (!template) {
        return reply.status(404).send({ error: 'Template not found' })
      }
      return reply.send(template)
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // PUT /templates/:id - update template (must belong to user's company)
  app.put('/templates/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const body = updateTemplateSchema.parse(request.body)
      const existing = await prisma.template.findFirst({ where: { id: (request.params as any).id, companyId: user.companyId } })
      if (!existing) {
        return reply.status(404).send({ error: 'Template not found' })
      }
      const updateData: Record<string, unknown> = { ...body }
      if (body.variables) {
        updateData.variables = JSON.stringify(body.variables)
      } else if (body.content) {
        updateData.variables = JSON.stringify(buildVariablesFromContent(body.content))
      }
      const template = await prisma.template.update({
        where: { id: (request.params as any).id },
        data: updateData as Parameters<typeof prisma.template.update>[0]['data'],
      })
      return reply.send(template)
    } catch (err) {
      if (err instanceof z.ZodError) {
        return reply.status(400).send({ error: 'Validation error', details: err.errors })
      }
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // DELETE /templates/:id - delete template (must belong to user's company)
  app.delete('/templates/:id', { preHandler: requireAdmin }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const existing = await prisma.template.findFirst({ where: { id: (request.params as any).id, companyId: user.companyId } })
      if (!existing) {
        return reply.status(404).send({ error: 'Template not found' })
      }
      // Soft delete — preserves references from existing form links
      await prisma.template.update({
        where: { id: (request.params as any).id },
        data: { isActive: false },
      })
      return reply.status(204).send()
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /templates/:id/variables - extract variables (own or global)
  app.get('/templates/:id/variables', { preHandler: requireAuth }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = (request as any).user
      const template = await prisma.template.findFirst({ where: { id: (request.params as any).id, OR: [{ companyId: user.companyId }, { isGlobal: true }] } })
      if (!template) {
        return reply.status(404).send({ error: 'Template not found' })
      }
      const keys = extractVariables(template.content)
      const storedVariables: Array<{ key: string }> = JSON.parse(template.variables || '[]')
      const storedMap = new Map(storedVariables.map(v => [v.key, v]))
      const variables = keys.map(key => storedMap.get(key) || buildVariablesFromContent(key)[0])
      return reply.send({ variables, raw: keys })
    } catch (err) {
      return reply.status(500).send({ error: 'Internal server error' })
    }
  })

  // GET /templates/system-variables - list available system variables
  app.get('/templates/system-variables', { preHandler: requireAuth }, async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.send(SYSTEM_VARIABLES)
  })
}
