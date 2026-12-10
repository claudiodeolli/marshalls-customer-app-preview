'use client';

import { fetchViaCEP } from '@/lib/viaCep';
import { useState } from 'react';
import type { ReactElement } from 'react';

function maskCep(cepValue: string): string {
  const digits = cepValue.replace(/\D/g, '').slice(0, 8);

  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

export default function MeusDadosPage(): ReactElement {
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');

  async function handleCepChange(rawCep: string): Promise<void> {
    setCep(maskCep(rawCep));
    const cepDigits = rawCep.replace(/\D/g, '');

    if (cepDigits.length !== 8) return;

    const address = await fetchViaCEP(cepDigits);

    if (address === null) return;

    setStreet(address.logradouro);
    setNeighborhood(address.bairro);
    setCity(address.cidade);
    setState(address.estado);
  }

  return (
    <div style={{ padding: '21px' }}>
      <div className="row">
        <div className="col-md-6 mb-2">
          <div className="card h-100">
            <div className="card-header">
              <h4 className="card-title mb-0">Minhas informações pessoais</h4>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Nome completo</label>
                <input className="form-control bg-light" type="text" placeholder="Seu nome completo" disabled />
              </div>
              <div className="form-group">
                <label className="form-label">E-mail</label>
                <input className="form-control bg-light" type="email" placeholder="seu@email.com" disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Telefone</label>
                <input className="form-control" type="text" placeholder="(00) 00000-0000" />
              </div>
              <div className="form-group">
                <label className="form-label">CPF</label>
                <input className="form-control bg-light" type="text" placeholder="000.000.000-00" disabled />
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6 mb-2">
          <div className="card h-100">
            <div className="card-header">
              <h4 className="card-title mb-0">Meu endereço</h4>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">CEP</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="00000-000"
                  inputMode="numeric"
                  value={cep}
                  onChange={(event) => handleCepChange(event.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rua</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="Nome da rua"
                  value={street}
                  onChange={(event) => setStreet(event.target.value)}
                />
              </div>
              <div className="row">
                <div className="col-5">
                  <div className="form-group">
                    <label className="form-label">Número</label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder="Nº"
                      inputMode="numeric"
                      value={number}
                      onChange={(event) => setNumber(event.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>
                <div className="col-7">
                  <div className="form-group">
                    <label className="form-label">Complemento</label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder="Apto, sala..."
                      value={complement}
                      onChange={(event) => setComplement(event.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Bairro</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="Nome do bairro"
                  value={neighborhood}
                  onChange={(event) => setNeighborhood(event.target.value)}
                />
              </div>
              <div className="row">
                <div className="col-8">
                  <div className="form-group">
                    <label className="form-label">Cidade</label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder="Sua cidade"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                    />
                  </div>
                </div>
                <div className="col-4">
                  <div className="form-group">
                    <label className="form-label">Estado</label>
                    <input
                      className="form-control"
                      type="text"
                      placeholder="UF"
                      value={state}
                      onChange={(event) => setState(event.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="row mt-1">
        <div className="col-12" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" style={{ padding: '10px 28px' }}>
            Atualizar Informações
          </button>
        </div>
      </div>
    </div>
  );
}
