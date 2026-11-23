import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_room')
  handleJoinRoom(client: Socket, room: string) {
    client.join(room);
  }

  emitOrderUpdate(orderId: string, payload: any) {
    if (this.server) {
      this.server.to(`order_${orderId}`).emit('order_updated', payload);
    }
  }

  emitStockAlert(payload: any) {
    if (this.server) {
      this.server.emit('stock_alert', payload);
    }
  }

  emitDashboardUpdate(payload: any) {
    if (this.server) {
      this.server.emit('dashboard_update', payload);
    }
  }
}
