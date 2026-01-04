# US 4.3.3 - Rebalanceamento de Docas (Dock Rebalancing)

## 1. Introdução

Este documento descreve a implementação técnica da funcionalidade de rebalanceamento de docas (US 4.3.3). O objetivo deste módulo é otimizar a distribuição de visitas de navios já aprovadas pelas docas disponíveis, visando minimizar o atraso esperado na partida e equilibrar a utilização dos recursos (gruas e capacidade de cais).

## 2. Arquitetura e Integração

O sistema de rebalanceamento foi implementado como um módulo do serviço de agendamento em Prolog (`PrologSchedulingService`), expondo uma API REST para consumo pelo Backend (C#).

### 2.1 Componentes Envolvidos

1.  **Backend (C#)**:
    *   Atua como cliente e fonte de dados.
    *   Envia a lista de visitas de navios aprovadas e suas alocações atuais para o serviço Prolog.
    *   Fornece APIs (`/api/dock`, `/api/vessel-records`) que o Prolog consulta para obter restrições físicas (comprimento, calado, tipos permitidos).

2.  **Server Prolog (`server.pl`)**:
    *   Expõe o endpoint `POST /rebalance`.
    *   Orquestra o fluxo: validação do pedido -> obtenção de dados auxiliares -> execução do algoritmo -> formatação da resposta.

3.  **Módulo de Lógica (`dock_rebalancer.pl`)**:
    *   Contém o "núcleo" algorítmico.
    *   Implementa as regras de negócio, cálculos de métricas e a heurística de otimização.

### 2.2 Fluxo de Dados

```mermaid
sequenceDiagram
    participant SPA as Frontend/Operator
    participant Backend as C# Backend
    participant Prolog as Prolog Service (Server)
    participant Rebalancer as Logic (dock_rebalancer)

    SPA->>Backend: Solicita rebalanceamento (Data X)
    Backend->>Prolog: POST /rebalance {date, vesselVisits...}
    Prolog->>Backend: GET /api/dock (Busca restrições das docas)
    Prolog->>Backend: GET /api/vessel-records (Busca detalhes dos navios)
    Prolog->>Rebalancer: rebalance_docks(Visits, Docks)
    Rebalancer->>Rebalancer: Avalia estado atual
    Rebalancer->>Rebalancer: Otimiza alocações
    Rebalancer->>Rebalancer: Calcula melhoria
    Rebalancer-->>Prolog: Resultado (Original vs Proposto)
    Prolog-->>Backend: JSON {metrics, reassignments...}
    Backend-->>SPA: Apresenta comparação para aprovação
```

## 3. Algoritmo de Rebalanceamento

O algoritmo implementado em `dock_rebalancer.pl` utiliza uma abordagem **Gulosa com Otimização Local (Greedy with Local Search)**. Ao contrário dos algoritmos de agendamento que constroem uma solução do zero, este algoritmo parte da solução atual (atribuições provisórias) e tenta melhorá-la iterativamente.

### 3.1 Estratégia de Otimização

O processo segue os seguintes passos:

1.  **Verificação de Compatibilidade**:
    *   Antes de qualquer movimento, o sistema verifica se o navio é fisicamente compatível com a doca (Comprimento, Calado e Tipo de Navio), consultando os dados reais do sistema.

2.  **Avaliação Inicial**:
    *   Calcula-se o atraso total esperado e a utilização das docas na configuração atual.
    *   O atraso é estimado com base na teoria de filas: `Delay = (Vessels / Cranes) - 1` (simplificado para janelas de 1h).

3.  **Redistribuição (Heurística)**:
    *   O algoritmo identifica docas "sobrecarregadas" (utilização > 90% ou fila excessiva).
    *   Identifica docas com maior capacidade de processamento (mais gruas).
    *   Tenta mover navios de docas ineficientes para docas mais eficientes, respeitando as restrições físicas.
    *   **Função de Custo (Score)**: Para decidir a melhor doca, utiliza-se uma pontuação que penaliza o atraso (inversamente proporcional ao nº de gruas) e a congestão atual.
        ```prolog
        Score = (DelayPerVessel * 100) + (Load * 10)
        ```
        *Menor Score é melhor.*

4.  **Cálculo de Melhoria**:
    *   O sistema compara o atraso total da solução original com a solução proposta.
    *   Gera uma lista de "Reassignments" (Reatribuições) explícita para o operador.

## 4. Métricas e Avaliação

O sistema avalia a qualidade da solução através de quatro métricas principais, retornadas tanto para o cenário original quanto para o proposto:

| Métrica | Descrição | Objetivo |
|---------|-----------|----------|
| **Total Delay** | Soma das horas de atraso estimadas para todos os navios. | Minimizar |
| **Avg Utilization** | Média da percentagem de ocupação das docas (base 24h). | Estabilizar (60-80%) |
| **Overloaded Docks** | Contagem de docas com utilização > 90%. | Reduzir a 0 |
| **Underutilized Docks** | Contagem de docas com utilização < 30%. | Reduzir (balancear) |

## 5. Detalhes de Implementação (Prolog)

### 5.1 Predicados Principais

*   `rebalance_docks/3`: Ponto de entrada principal.
*   `optimize_dock_assignments/3`: Core da lógica de redistribuição.
*   `find_better_dock/5`: Encontra uma doca alternativa que reduza o atraso para um navio específico.
*   `vessel_fits_dock/6`: Valida restrições físicas (Hard Constraints).

### 5.2 Tratamento de Erros e Fallbacks

Dado que o sistema depende de dados externos (Backend), foram implementados mecanismos de segurança (`safe_* predicates`):
*   Se a API do Backend falhar, o sistema tenta usar dados em cache ou fallbacks permissivos para não interromper o fluxo, mas loga o erro.
*   Se não for possível melhorar a solução (ex: todas as docas cheias), o sistema retorna a alocação original com melhoria de 0%.

## 6. Detalhes de Implementação (C# Backend)

O backend em .NET Core atua como o facilitador do processo, garantindo que as regras de negócio do domínio sejam respeitadas antes e depois da otimização.

### 6.1 Serviços e Controladores

*   **`VesselVisitController`**:
    *   `POST /rebalance/proposal`: Endpoint que inicia o processo. Recebe uma data, coleta todas as visitas aprovadas para esse dia e envia para o Prolog.
    *   `POST /rebalance/apply`: Endpoint que recebe a lista de reatribuições confirmadas pelo operador e as aplica no sistema.

*   **`VesselVisitService`**:
    *   **`GetDockRebalanceProposal`**:
        *   Recupera visitas do repositório.
        *   Enriquece os dados com características físicas dos navios (comprimento, calado) obtidas de `VesselRecordRepository`.
        *   Comunica com o serviço Prolog via HTTP.
    *   **`ApplyDockRebalance`**:
        *   Valida se a doca de destino existe e está disponível (verificação de conflitos temporais).
        *   Invoca o método de domínio `ReassignDock`.
        *   Persiste as alterações numa transação atómica (`UnitOfWork`).

### 6.2 Lógica de Domínio (`VesselVisit.cs`)

A entidade `VesselVisit` possui um método específico para esta operação, garantindo a integridade do agregado:

```csharp
public void ReassignDock(int officerId, int newDockId, string reason)
{
    // Validações de estado (apenas Approved)
    if (Status != VesselVisitStatus.Approved)
        throw new InvalidOperationException(...);

    // Registo da decisão no log de auditoria
    var decision = new VesselVisitDecision(
        Id,
        DecisionType.Approved,
        officerId,
        newDockId,
        $"Dock rebalanced... Reason: {reason}");
    _decisionLog.Add(decision);
    
    // Atualização da doca
    AssignedDockId = newDockId;
}
```

## 7. Conclusão

A solução atende aos critérios de aceitação ao:
1.  Manter as atribuições existentes como base.
2.  Avaliar o balanço de carga e atrasos.
3.  Respeitar restrições físicas (via integração com Backend).
4.  Fornecer dados claros (Original vs Proposto) para a tomada de decisão do operador.
