# Guia de Instalação e Desenvolvimento Local

## Pré-requisitos

- **Node.js 20+** (testado com Node.js 26 LTS) e `npm`
- **Git**
- Conta gratuita no **Supabase** (opcional para visualização em Modo Demonstração; obrigatória para persistência real)

## Passo a passo

1. **Clonar o repositório:**
   ```bash
   git clone https://github.com/srglana-cyber/amarolanari.git
   cd amarolanari
   ```

2. **Instalar as dependências:**
   ```bash
   npm install
   ```

3. **Configurar variáveis de ambiente:**
   Copie `.env.example` para `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

4. **Executar em desenvolvimento:**
   ```bash
   npm run dev
   ```
   Acesse `http://localhost:3000`.

5. **Verificações de qualidade antes de publicar:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```
