<script>
        const stripe = Stripe("{{ stripe_public_key }}");
        let valorProduto = 100.0;
        let valorFreteCalculado = 0.0;

        const infoFrete = document.getElementById("info-frete");
        const resumoFrete = document.getElementById("resumo-frete");
        const resumoTotal = document.getElementById("resumo-total");
        const checkoutButton = document.getElementById("checkout-button");

        function atualizarResumoFrete() {
            resumoFrete.innerText = `Frete: R$ ${valorFreteCalculado.toFixed(2)}`;
            const total = valorProduto + valorFreteCalculado;
            resumoTotal.innerText = `Total: R$ ${total.toFixed(2)}`;
            checkoutButton.disabled = valorFreteCalculado <= 0;
        }

        function exibirErroFrete(mensagem) {
            infoFrete.innerHTML = `<p class="text-danger"><strong>Não foi possível calcular o frete.</strong><br>${mensagem}</p>`;
            valorFreteCalculado = 0.0;
            atualizarResumoFrete();
        }

        function calcularFrete() {
            const endereco = document.getElementById("endereco").value;
            if (!endereco || !endereco.trim()) {
                exibirErroFrete('Por favor, informe o endereço para calcular o frete.');
                return;
            }

            valorFreteCalculado = 0.0;
            atualizarResumoFrete();
            infoFrete.innerHTML = '<p class="text-muted">Calculando frete...</p>';

            fetch("/api/calcular-frete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ endereco_destino: endereco })
            })
            .then(async res => {
                const data = await res.json().catch(() => ({}));
                if (!res.ok && !data.valor_frete) {
                    throw new Error(data.erro || 'Não foi possível calcular o frete.');
                }
                return data;
            })
            .then(data => {
                valorFreteCalculado = Number(data.valor_frete) || 29.9;
                const tipoFrete = data.fallback ? 'Frete padrão' : data.modalidade;
                const distanciaTexto = data.fallback ? 'uso do valor padrão' : `${data.distancia_km} km`;
                const tempoTexto = data.fallback ? 'estimativa indisponível' : data.tempo_estimado;

                infoFrete.innerHTML = 
                    `<p class="text-success"><strong>Modalidade:</strong> ${tipoFrete}<br>` +
                    `<strong>Distância:</strong> ${distanciaTexto} (<em>${tempoTexto}</em>)<br>` +
                    `<strong>Frete:</strong> R$ ${valorFreteCalculado.toFixed(2)}</p>`;

                atualizarResumoFrete();
            })
            .catch(err => {
                console.error('Erro ao calcular frete:', err);
                exibirErroFrete(err.message);
            });
        }

        checkoutButton.addEventListener("click", () => {
            fetch("/criar-checkout-session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ valor_produto: valorProduto, valor_frete: valorFreteCalculado })
            })
            .then(res => res.json())
            .then(session => {
                return stripe.redirectToCheckout({ sessionId: session.id });
            })
            .catch(error => console.error("Erro:", error));
        });

        atualizarResumoFrete();
    </script>