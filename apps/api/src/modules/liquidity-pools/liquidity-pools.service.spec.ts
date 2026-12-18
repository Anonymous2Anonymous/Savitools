import { BadGatewayException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { LiquidityPoolsService } from './liquidity-pools.service';
import { WatchedPool } from './entities/watched-pool.entity';
import { fetchFromHorizon } from '../simulator/horizon.util';

jest.mock('../simulator/horizon.util', () => (
  Object.assign({}, jest.requireActual('../simulator/horizon.util'), {
    fetchFromHorizon: jest.fn(),
  })
));

describe('LiquidityPoolsService (Horizon error handling)', () => {
  let service: LiquidityPoolsService;
  const fetchMock = fetchFromHorizon as jest.Mock;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LiquidityPoolsService,
        {
          provide: getRepositoryToken(WatchedPool),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<LiquidityPoolsService>(LiquidityPoolsService);
  });

  it('distinguishes a missing liquidity pool (404) from an unavailable Horizon server', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Request failed with status code 404'));
    await expect(service.getPoolDetails('a468d41d61e00000000000000000000000000000000000000000000000000000', 'testnet'))
      .rejects.toThrow(NotFoundException);

    fetchMock.mockRejectedValueOnce(new Error('Request failed with status code 503'));
    await expect(service.getPoolDetails('a468d41d61e00000000000000000000000000000000000000000000000000000', 'testnet'))
      .rejects.toThrow(BadGatewayException);

    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await expect(service.getPoolDetails('a468d41d61e00000000000000000000000000000000000000000000000000000', 'testnet'))
      .rejects.toThrow(BadGatewayException);
  });
});
