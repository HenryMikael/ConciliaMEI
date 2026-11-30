export const TERMS_VERSION = "1.0";
export const TERMS_UPDATED_AT = "28/11/2026";

function Section({ title, children }) {
    return (
        <section className="space-y-2">
            <h3 className="border-l-[3px] border-foreground pl-3 text-sm font-extrabold">
                {title}
            </h3>
            <div className="text-sm leading-relaxed text-muted-foreground">
                {children}
            </div>
        </section>
    );
}

export function TermsOfUseBody() {
    return (
        <>
            <p id="terms-intro" className="text-sm leading-relaxed">
                Estes Termos de Uso estabelecem as condições para acesso e
                utilização do ConciliaMEI. Ao criar uma conta e utilizar a
                plataforma, o usuário declara que leu e compreendeu estas
                condições. A utilização do serviço depende da aceitação
                expressa destes Termos e do Aviso de Privacidade.
            </p>

            <Section title="1. Identificação e finalidade do serviço">
                <p>
                    O ConciliaMEI é uma plataforma destinada à organização
                    financeira, ao gerenciamento de contas e movimentações
                    e ao auxílio na conciliação de registros financeiros.
                    O serviço disponibiliza recursos para que o usuário
                    registre informações, importe extratos compatíveis e
                    acompanhe suas receitas e despesas.
                </p>
            </Section>

            <Section title="2. Cadastro e acesso à conta">
                <p>
                    Para utilizar as funcionalidades que exigem autenticação,
                    o usuário deverá fornecer informações verdadeiras,
                    completas e atualizadas. O usuário é responsável por
                    manter a confidencialidade de suas credenciais e por
                    todas as atividades realizadas em sua conta.
                </p>
                <p>
                    Caso suspeite de acesso não autorizado, deverá comunicar
                    o ocorrido pelo canal de contato informado nestes Termos.
                    O ConciliaMEI poderá adotar medidas de segurança para
                    proteger contas e informações.
                </p>
            </Section>

            <Section title="3. Elegibilidade e responsabilidade pelas informações">
                <p>
                    O usuário declara que possui capacidade legal para
                    utilizar o serviço e que as informações inseridas são
                    legítimas. Quando utilizar a plataforma em nome de
                    empresa ou terceiro, declara possuir autorização
                    necessária para isso.
                </p>
                <p>
                    O usuário deve revisar os dados cadastrados e corrigir
                    eventuais erros. O ConciliaMEI não garante a exatidão
                    de informações fornecidas incorretamente pelo usuário
                    ou contidas em arquivos importados.
                </p>
            </Section>

            <Section title="4. Contas e movimentações financeiras">
                <p>
                    A plataforma permite cadastrar contas financeiras,
                    saldos, receitas, despesas e outras movimentações.
                    O usuário é responsável pela consistência dos registros
                    que inserir e pela conferência das informações exibidas.
                </p>
                <p>
                    Os registros da plataforma têm finalidade de organização
                    e acompanhamento. Não substituem extratos oficiais,
                    comprovantes emitidos por instituições financeiras,
                    escrituração contábil ou documentos fiscais.
                </p>
            </Section>

            <Section title="5. Importação de extratos OFX e CSV">
                <p>
                    O usuário poderá importar arquivos nos formatos
                    disponibilizados e suportados pela plataforma, como
                    OFX e CSV. Antes do envio, deverá verificar o conteúdo
                    do arquivo e assegurar que possui autorização para
                    compartilhar as informações nele contidas.
                </p>
                <p>
                    O ConciliaMEI não solicita senha bancária, token,
                    código de autenticação ou credenciais de acesso
                    à instituição financeira para realizar a importação
                    manual de arquivos.
                </p>
            </Section>

            <Section title="6. Conciliação bancária e sugestões automáticas">
                <p>
                    A plataforma pode comparar movimentações importadas
                    com registros cadastrados, utilizando informações como
                    valor, data e descrição. O sistema poderá apresentar
                    possíveis correspondências para análise do usuário.
                </p>
                <p>
                    Uma sugestão de correspondência não confirma, por si só,
                    a realização de pagamento ou recebimento. Cabe ao
                    usuário conferir as informações e decidir se confirma
                    ou não uma conciliação.
                </p>
            </Section>

            <Section title="7. Limitações do serviço">
                <p>
                    O ConciliaMEI é uma ferramenta de apoio à organização
                    financeira. Não presta serviços bancários, não movimenta
                    recursos financeiros em nome do usuário e não garante
                    que os dados importados estejam completos ou livres
                    de inconsistências.
                </p>
                <p>
                    A plataforma não substitui orientação contábil, jurídica
                    ou financeira profissional. Decisões tomadas com base
                    nos dados apresentados são de responsabilidade do usuário.
                </p>
            </Section>

            <Section title="8. Uso permitido da plataforma">
                <p>O usuário compromete-se a:</p>
                <ul className="list-disc space-y-1 pl-5">
                    <li>Utilizar o serviço de forma lícita e de acordo com estes Termos.</li>
                    <li>Não tentar acessar contas, dados ou áreas sem autorização.</li>
                    <li>Não interferir no funcionamento, na segurança ou na disponibilidade da plataforma.</li>
                    <li>Não transmitir códigos maliciosos ou conteúdo destinado a comprometer sistemas.</li>
                    <li>Não utilizar o serviço para atividades fraudulentas ou ilícitas.</li>
                    <li>Respeitar direitos de terceiros e a legislação aplicável.</li>
                </ul>
            </Section>

            <Section title="9. Segurança e disponibilidade">
                <p>
                    São adotadas medidas técnicas e administrativas
                    compatíveis com a natureza do serviço para proteger
                    a plataforma e os dados tratados. Apesar dos esforços,
                    nenhum sistema conectado à internet está livre de
                    riscos ou pode garantir disponibilidade ininterrupta.
                </p>
                <p>
                    Poderão ocorrer interrupções para manutenção,
                    atualização, correção de falhas ou por circunstâncias
                    externas. Sempre que viável, serão adotadas medidas
                    para reduzir os impactos dessas interrupções.
                </p>
            </Section>

            <Section title="10. Propriedade intelectual">
                <p>
                    Os elementos da plataforma, incluindo sua identidade
                    visual, interface, código, textos e organização,
                    são protegidos pelas normas aplicáveis de propriedade
                    intelectual, respeitados os direitos de terceiros.
                </p>
                <p>
                    O acesso ao ConciliaMEI concede ao usuário uma autorização
                    limitada, pessoal, não exclusiva e revogável para
                    utilização do serviço conforme sua finalidade. Não é
                    permitido copiar, modificar, distribuir ou explorar
                    comercialmente elementos protegidos sem autorização,
                    salvo nas hipóteses permitidas em lei.
                </p>
            </Section>

            <Section title="11. Dados pessoais e privacidade">
                <p>
                    O tratamento de dados pessoais relacionado ao uso da
                    plataforma é explicado no Aviso de Privacidade, que
                    integra o conjunto de documentos aplicáveis ao serviço.
                    O usuário deverá consultar esse documento para conhecer
                    as categorias de dados, finalidades, direitos e canais
                    de atendimento.
                </p>
                <p>
                    A confirmação de leitura do Aviso de Privacidade não
                    substitui eventual consentimento específico exigido
                    para operações que dependam dessa base legal.
                </p>
            </Section>

            <Section title="12. Suspensão, encerramento e exclusão da conta">
                <p>
                    O usuário poderá deixar de utilizar o serviço e solicitar
                    o encerramento de sua conta pelos recursos disponibilizados
                    na plataforma ou pelo canal de contato. A exclusão e a
                    conservação de dados observarão o Aviso de Privacidade
                    e as obrigações legais aplicáveis.
                </p>
                <p>
                    O ConciliaMEI poderá restringir ou suspender o acesso
                    quando necessário para proteger a segurança da plataforma,
                    cumprir obrigação legal ou apurar uso que viole estes
                    Termos, observadas as normas aplicáveis.
                </p>
            </Section>

            <Section title="13. Alterações destes Termos">
                <p>
                    Estes Termos poderão ser atualizados em razão de mudanças
                    no serviço, em seus recursos ou na legislação aplicável.
                    A versão vigente e sua data de atualização serão
                    informadas no documento. Alterações que exijam nova
                    aceitação serão apresentadas ao usuário antes da
                    continuidade do uso das funcionalidades protegidas.
                </p>
            </Section>

            <Section title="14. Legislação aplicável e contato">
                <p>
                    Estes Termos são regidos pelas leis da República
                    Federativa do Brasil. Eventuais controvérsias serão
                    tratadas conforme as regras legais de competência
                    aplicáveis, respeitados os direitos do consumidor
                    quando incidentes.
                </p>
                <p>
                    Dúvidas, solicitações ou comunicações relacionadas
                    a estes Termos poderão ser encaminhadas para:
                </p>
                <p>
                    <strong>E-mail:</strong>{" "}
                    <a className="underline" href="mailto:conciliamei@gmail.com">
                        conciliamei@gmail.com
                    </a>
                </p>
            </Section>

            <p className="rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
                ConciliaMEI • Termos de Uso • Versão {TERMS_VERSION}
                {" "}• Atualizados em {TERMS_UPDATED_AT}
            </p>
        </>
    );
}
